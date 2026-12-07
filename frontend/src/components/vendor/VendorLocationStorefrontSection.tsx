"use client";

import React from "react";
import { Compass, ExternalLink, MapPin, Navigation } from "lucide-react";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  formatStructuredAddress,
  resolveVendorCoordinates,
} from "@/lib/locationUtils";

interface Props {
  vendor: any;
  displayName: string;
  previewMode?: boolean;
}

export function VendorLocationStorefrontSection({
  vendor,
  displayName,
  previewMode = false,
}: Props) {
  const details = vendor?.locationDetails || {};
  const formattedAddress =
    vendor?.address ||
    formatStructuredAddress({
      building: details.building,
      road: details.road,
      area: details.area,
      landmark: details.landmark,
      addressLine1: vendor?.addressLine1 || vendor?.address_line1,
      addressLine2: vendor?.addressLine2 || vendor?.address_line2,
      city: vendor?.city,
      state: vendor?.state,
      pincode: vendor?.pincode,
    }) ||
    vendor?.location ||
    "";

  const coords = resolveVendorCoordinates({
    latitude: vendor?.latitude,
    longitude: vendor?.longitude,
    googleMapsUrl: vendor?.googleMaps || vendor?.maps_url || vendor?.google_maps_url,
  });

  const directionsUrl =
    vendor?.directionsUrl ||
    buildGoogleMapsDirectionsUrl({
      latitude: vendor?.latitude,
      longitude: vendor?.longitude,
      googleMapsUrl: vendor?.googleMaps || vendor?.maps_url || vendor?.google_maps_url,
      address: formattedAddress,
      city: vendor?.city,
      state: vendor?.state,
      businessName: displayName,
    });

  const embedUrl = buildGoogleMapsEmbedUrl({
    latitude: vendor?.latitude,
    longitude: vendor?.longitude,
    googleMapsUrl: vendor?.googleMaps || vendor?.maps_url || vendor?.google_maps_url,
    address: formattedAddress,
    city: vendor?.city,
    state: vendor?.state,
    businessName: displayName,
  });

  const hasSavedLocation = Boolean(formattedAddress || coords || vendor?.googleMaps);

  return (
    <section
      data-testid="vendor-location-section"
      className="bg-white rounded-2xl p-4 sm:p-6 border border-gold/15 shadow-2xs space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gold/10 pb-3">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-bold text-charcoal flex items-center gap-2">
            <MapPin className="w-4.5 h-4.5 text-[#0F4C45]" />
            Location &amp; Directions
          </h2>
          <p className="text-xs text-charcoal/60 mt-0.5">
            Visit {displayName} or open turn-by-turn directions in Google Maps
          </p>
        </div>

        {hasSavedLocation && directionsUrl && (
          <a
            href={previewMode ? "#" : directionsUrl}
            target={previewMode ? undefined : "_blank"}
            rel={previewMode ? undefined : "noopener noreferrer"}
            data-testid="get-directions-btn"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F4C45] text-white font-bold text-xs hover:bg-[#09312d] transition-colors shadow-xs shrink-0"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Get Directions</span>
            <ExternalLink className="w-3 h-3 opacity-80" />
          </a>
        )}
      </div>

      {hasSavedLocation ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-5 rounded-xl bg-[#FAF7F2] border border-gold/15 p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F4C45] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                Saved Business Address
              </div>
              <p className="font-serif font-semibold text-base text-charcoal">
                {displayName}
              </p>
              {formattedAddress && (
                <p
                  data-testid="vendor-saved-address"
                  className="text-xs sm:text-sm text-charcoal/80 leading-relaxed"
                >
                  {formattedAddress}
                </p>
              )}
              {coords && (
                <p className="text-[11px] text-charcoal/55 font-medium pt-1">
                  Map Pin: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </p>
              )}
            </div>

            {directionsUrl && (
              <a
                href={previewMode ? "#" : directionsUrl}
                target={previewMode ? undefined : "_blank"}
                rel={previewMode ? undefined : "noopener noreferrer"}
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-3.5 rounded-xl bg-white border border-gold/30 text-[#0F4C45] font-bold text-xs hover:bg-gold/10 transition-colors"
              >
                <Compass className="w-3.5 h-3.5" />
                Open in Google Maps
              </a>
            )}
          </div>

          <div className="lg:col-span-7 rounded-xl overflow-hidden border border-gold/20 bg-[#FAF7F2] min-h-[220px]">
            {embedUrl ? (
              <iframe
                title={`${displayName} Location Map`}
                src={embedUrl}
                className="w-full h-full min-h-[220px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="h-full min-h-[220px] flex items-center justify-center text-xs text-charcoal/60 p-4 text-center">
                Map preview available once address or pin coordinates are configured.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#FAF7F2] border border-gold/15 p-5 text-center space-y-1.5">
          <MapPin className="w-5 h-5 text-[#0F4C45]/50 mx-auto" />
          <p className="text-xs font-semibold text-charcoal">
            Location details not added yet
          </p>
          <p className="text-xs text-charcoal/60">
            Address and Google Maps directions will appear once published by {displayName}.
          </p>
        </div>
      )}
    </section>
  );
}
