-- Direct login verification RPC function (bypasses public.users RLS cleanly without exposing password_hash)
-- File: database/migrations/20261203000001_direct_login_rpc.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.authenticate_account_direct(
    p_identifier TEXT DEFAULT NULL,
    p_password TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_ident TEXT;
    v_digits TEXT;
    v_vc_email TEXT;
    v_user RECORD;
    v_hash TEXT;
    v_salt TEXT;
    v_expected_hex TEXT;
    v_pw_bytes BYTEA;
    v_u BYTEA;
    v_dk_bits BIT(512);
    v_i INTEGER;
    v_valid BOOLEAN := FALSE;
    v_roles JSONB := '[]'::jsonb;
    v_vendor JSONB := NULL;
BEGIN
    v_ident := LOWER(TRIM(COALESCE(p_identifier, '')));
    IF v_ident = '' OR COALESCE(p_password, '') = '' THEN
        RETURN jsonb_build_object('found', false, 'password_valid', false);
    END IF;

    IF POSITION('@' IN v_ident) > 0 THEN
        SELECT id, email, password_hash, full_name, name, phone, is_active, is_verified
        INTO v_user
        FROM public.users
        WHERE LOWER(TRIM(email)) = v_ident
        LIMIT 1;

        IF v_user.id IS NULL THEN
            SELECT u.id, u.email, u.password_hash, u.full_name, u.name, u.phone, u.is_active, u.is_verified
            INTO v_user
            FROM public.vendor_contacts vc
            JOIN public.vendors v ON v.id = vc.vendor_id
            JOIN public.users u ON u.id = v.user_id
            WHERE LOWER(TRIM(vc.email)) = v_ident
              AND v.deleted_at IS NULL
            LIMIT 1;
        END IF;
    ELSE
        v_digits := RIGHT(REGEXP_REPLACE(v_ident, '\D', '', 'g'), 10);
        IF LENGTH(v_digits) >= 10 THEN
            SELECT id, email, password_hash, full_name, name, phone, is_active, is_verified
            INTO v_user
            FROM public.users
            WHERE RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\D', '', 'g'), 10) = v_digits
            LIMIT 1;

            IF v_user.id IS NULL THEN
                SELECT u.id, u.email, u.password_hash, u.full_name, u.name, u.phone, u.is_active, u.is_verified
                INTO v_user
                FROM public.vendor_contacts vc
                JOIN public.vendors v ON v.id = vc.vendor_id
                JOIN public.users u ON u.id = v.user_id
                WHERE RIGHT(REGEXP_REPLACE(COALESCE(vc.phone, ''), '\D', '', 'g'), 10) = v_digits
                  AND v.deleted_at IS NULL
                LIMIT 1;
            END IF;

            IF v_user.id IS NULL THEN
                SELECT LOWER(TRIM(email))
                INTO v_vc_email
                FROM public.vendor_contacts
                WHERE RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\D', '', 'g'), 10) = v_digits
                  AND email IS NOT NULL
                LIMIT 1;

                IF v_vc_email IS NOT NULL THEN
                    SELECT id, email, password_hash, full_name, name, phone, is_active, is_verified
                    INTO v_user
                    FROM public.users
                    WHERE LOWER(email) = v_vc_email
                    LIMIT 1;
                END IF;
            END IF;

            IF v_user.id IS NULL THEN
                SELECT id, email, password_hash, full_name, name, phone, is_active, is_verified
                INTO v_user
                FROM public.users
                WHERE LOWER(email) = v_digits || '@partner.cloche.luxury'
                LIMIT 1;
            END IF;
        END IF;
    END IF;

    IF v_user.id IS NULL THEN
        RETURN jsonb_build_object('found', false, 'password_valid', false);
    END IF;

    v_hash := COALESCE(v_user.password_hash, '');

    IF v_hash ~ '^\$2[aby]\$' THEN
        v_valid := (crypt(p_password, v_hash) = v_hash);
    ELSIF POSITION(':' IN v_hash) > 0 THEN
        v_salt := SPLIT_PART(v_hash, ':', 1);
        v_expected_hex := LOWER(SPLIT_PART(v_hash, ':', 2));
        IF LENGTH(v_expected_hex) = 128 AND v_expected_hex ~ '^[0-9a-f]{128}$' THEN
            v_pw_bytes := convert_to(p_password, 'utf8');
            v_u := hmac(convert_to(v_salt, 'utf8') || decode('00000001', 'hex'), v_pw_bytes, 'sha512');
            v_dk_bits := ('x' || encode(v_u, 'hex'))::bit(512);
            FOR v_i IN 2..100000 LOOP
                v_u := hmac(v_u, v_pw_bytes, 'sha512');
                v_dk_bits := v_dk_bits # ('x' || encode(v_u, 'hex'))::bit(512);
            END LOOP;
            v_valid := (v_dk_bits = ('x' || v_expected_hex)::bit(512));

            IF v_valid THEN
                UPDATE public.users
                SET password_hash = crypt(p_password, gen_salt('bf', 10)),
                    updated_at = NOW()
                WHERE id = v_user.id;
            END IF;
        END IF;
    END IF;

    IF NOT v_valid THEN
        RETURN jsonb_build_object('found', true, 'password_valid', false);
    END IF;

    SELECT COALESCE(jsonb_agg(DISTINCT r.name), '[]'::jsonb)
    INTO v_roles
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = v_user.id;

    SELECT jsonb_build_object(
        'id', v.id,
        'vendor_code', v.vendor_code,
        'status', v.status,
        'publication_status', v.publication_status,
        'category_id', v.category_id,
        'onboarding_stage', v.onboarding_stage,
        'category_slug', vc.slug,
        'category_name', vc.name,
        'business_name', vp.business_name,
        'slug', vp.slug,
        'city', vp.city,
        'state', vp.state
    )
    INTO v_vendor
    FROM public.vendors v
    LEFT JOIN public.vendor_categories vc ON vc.id = v.category_id
    LEFT JOIN public.vendor_profiles vp ON vp.vendor_id = v.id
    WHERE v.user_id = v_user.id AND v.deleted_at IS NULL
    LIMIT 1;

    RETURN jsonb_build_object(
        'found', true,
        'password_valid', true,
        'user', jsonb_build_object(
            'id', v_user.id,
            'email', v_user.email,
            'full_name', v_user.full_name,
            'name', v_user.name,
            'phone', v_user.phone,
            'is_active', COALESCE(v_user.is_active, true),
            'is_verified', COALESCE(v_user.is_verified, true)
        ),
        'roles', v_roles,
        'vendor', v_vendor
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.authenticate_account_direct(TEXT, TEXT) TO anon, authenticated, service_role;
