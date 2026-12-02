-- Direct verification-free account registration RPC function (bypasses users/user_roles RLS cleanly)
-- File: database/migrations/20261202000002_direct_registration_rpc.sql

CREATE OR REPLACE FUNCTION public.register_account_direct(
    p_id UUID DEFAULT NULL,
    p_email TEXT DEFAULT NULL,
    p_password_hash TEXT DEFAULT NULL,
    p_full_name TEXT DEFAULT NULL,
    p_phone TEXT DEFAULT NULL,
    p_role TEXT DEFAULT 'customer'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_clean_email TEXT;
    v_clean_phone TEXT;
    v_clean_name TEXT;
    v_target_role TEXT;
    v_user_id UUID;
    v_role_id UUID;
    v_has_vendor BOOLEAN := FALSE;
BEGIN
    v_clean_email := LOWER(TRIM(COALESCE(p_email, '')));
    IF v_clean_email = '' THEN
        RETURN jsonb_build_object('success', false, 'code', 'INVALID_EMAIL', 'message', 'Valid email is required.');
    END IF;

    v_clean_phone := NULLIF(REGEXP_REPLACE(COALESCE(p_phone, ''), '\D', '', 'g'), '');
    IF v_clean_phone IS NOT NULL AND LENGTH(v_clean_phone) > 10 THEN
        v_clean_phone := RIGHT(v_clean_phone, 10);
    END IF;

    v_clean_name := NULLIF(TRIM(COALESCE(p_full_name, '')), '');
    IF v_clean_name IS NULL THEN
        v_clean_name := SPLIT_PART(v_clean_email, '@', 1);
    END IF;

    v_target_role := CASE WHEN LOWER(TRIM(COALESCE(p_role, 'customer'))) = 'vendor' THEN 'vendor' ELSE 'customer' END;

    SELECT id INTO v_user_id
    FROM public.users
    WHERE LOWER(email) = v_clean_email
    LIMIT 1;

    IF v_user_id IS NOT NULL THEN
        IF v_target_role = 'vendor' THEN
            SELECT EXISTS (
                SELECT 1 FROM public.vendors WHERE user_id = v_user_id AND deleted_at IS NULL
            ) INTO v_has_vendor;

            IF v_has_vendor THEN
                RETURN jsonb_build_object(
                    'success', false,
                    'code', 'ALREADY_EXISTS',
                    'message', 'An account with this email already exists. Please use Vendor Log In instead.'
                );
            END IF;

            BEGIN
                UPDATE public.users
                SET
                    password_hash = COALESCE(NULLIF(p_password_hash, ''), password_hash),
                    phone = COALESCE(v_clean_phone, phone),
                    is_active = true,
                    is_verified = true,
                    email_verified_at = COALESCE(email_verified_at, NOW()),
                    updated_at = NOW()
                WHERE id = v_user_id;
            EXCEPTION WHEN unique_violation THEN
                UPDATE public.users
                SET
                    password_hash = COALESCE(NULLIF(p_password_hash, ''), password_hash),
                    is_active = true,
                    is_verified = true,
                    email_verified_at = COALESCE(email_verified_at, NOW()),
                    updated_at = NOW()
                WHERE id = v_user_id;
            END;
        ELSE
            RETURN jsonb_build_object(
                'success', false,
                'code', 'ALREADY_EXISTS',
                'message', 'An account with this email address already exists. Please log in instead.'
            );
        END IF;
    ELSE
        v_user_id := COALESCE(p_id, gen_random_uuid());
        BEGIN
            INSERT INTO public.users (
                id,
                email,
                password_hash,
                full_name,
                name,
                phone,
                is_active,
                is_verified,
                email_verified_at
            ) VALUES (
                v_user_id,
                v_clean_email,
                p_password_hash,
                v_clean_name,
                v_clean_name,
                v_clean_phone,
                true,
                true,
                NOW()
            );
        EXCEPTION WHEN unique_violation THEN
            -- Retry without phone if phone triggered unique violation; re-check email race if needed
            SELECT id INTO v_user_id FROM public.users WHERE LOWER(email) = v_clean_email LIMIT 1;
            IF v_user_id IS NULL THEN
                v_user_id := COALESCE(p_id, gen_random_uuid());
                INSERT INTO public.users (
                    id,
                    email,
                    password_hash,
                    full_name,
                    name,
                    phone,
                    is_active,
                    is_verified,
                    email_verified_at
                ) VALUES (
                    v_user_id,
                    v_clean_email,
                    p_password_hash,
                    v_clean_name,
                    v_clean_name,
                    NULL,
                    true,
                    true,
                    NOW()
                );
            END IF;
        END;
    END IF;

    SELECT id INTO v_role_id FROM public.roles WHERE name = v_target_role LIMIT 1;
    IF v_role_id IS NULL THEN
        INSERT INTO public.roles (name, description)
        VALUES (v_target_role, UPPER(v_target_role) || ' role')
        ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
        RETURNING id INTO v_role_id;
    END IF;

    IF v_role_id IS NOT NULL THEN
        INSERT INTO public.user_roles (user_id, role_id)
        VALUES (v_user_id, v_role_id)
        ON CONFLICT (user_id, role_id) DO NOTHING;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'user_id', v_user_id,
        'email', v_clean_email,
        'is_verified', true
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_account_direct(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
