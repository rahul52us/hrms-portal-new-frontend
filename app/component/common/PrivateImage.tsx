"use client";
import axios from "axios";
import { Avatar, AvatarProps, Image, ImageProps } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import stores from "@/app/store/stores";
import { BACKEND_URL } from "@/app/config/utils/variables";

const PRIVATE_COMPANY_LOGO_RE = /^\/company\/logos\/[a-f0-9]{24}\/[a-f0-9]{24}$/i;
const PRIVATE_PROFILE_PHOTO_RE = /^\/user\/profile-photos\/[a-f0-9]{24}\/[a-f0-9]{24}$/i;

function extractPrivatePath(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const cleanDirect = trimmed.split("?")[0];
  if (PRIVATE_COMPANY_LOGO_RE.test(cleanDirect) || PRIVATE_PROFILE_PHOTO_RE.test(cleanDirect)) {
    return cleanDirect;
  }

  const withSlash = cleanDirect.startsWith("/") ? cleanDirect : `/${cleanDirect}`;
  if (PRIVATE_COMPANY_LOGO_RE.test(withSlash) || PRIVATE_PROFILE_PHOTO_RE.test(withSlash)) {
    return withSlash;
  }

  // Handle absolute backend URLs that embed a protected logo/profile-photo path
  try {
    const parsed = new URL(trimmed);
    const backendOrigin = BACKEND_URL ? new URL(BACKEND_URL).origin : "";
    if (!backendOrigin || parsed.origin === backendOrigin) {
      const apiPrefixStripped = parsed.pathname.replace(/^\/api(?=\/)/i, "");
      if (PRIVATE_COMPANY_LOGO_RE.test(apiPrefixStripped) || PRIVATE_PROFILE_PHOTO_RE.test(apiPrefixStripped)) {
        return apiPrefixStripped;
      }
      if (PRIVATE_COMPANY_LOGO_RE.test(parsed.pathname) || PRIVATE_PROFILE_PHOTO_RE.test(parsed.pathname)) {
        return parsed.pathname;
      }
    }
  } catch {
    // Not an absolute URL
  }

  return null;
}

export const isPrivateCompanyLogoUrl = (url: string) => {
  const path = extractPrivatePath(url);
  return Boolean(path && PRIVATE_COMPANY_LOGO_RE.test(path));
};
export const isPrivateProfilePhotoUrl = (url: string) => {
  const path = extractPrivatePath(url);
  return Boolean(path && PRIVATE_PROFILE_PHOTO_RE.test(path));
};
const isPrivateImageUrl = (url: string) => Boolean(extractPrivatePath(url));

/** Native img requests cannot carry our Bearer token. Fetch only known internal image routes, then expose a local blob. */
export function usePrivateImage(source?: string) {
  const actorId = stores.auth.user?._id || "";
  const privatePath = source ? extractPrivatePath(source) : null;
  const [resolved, setResolved] = useState<{ key: string; url: string } | null>(null);
  const key = `${actorId}:${privatePath || source || ""}`;

  useEffect(() => {
    if (!privatePath) return;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    axios
      .get<Blob>(privatePath, { responseType: "blob", signal: controller.signal })
      .then(({ data }) => {
        const profilePhoto = PRIVATE_PROFILE_PHOTO_RE.test(privatePath);
        const allowedTypes = profilePhoto ? ["image/png", "image/jpeg", "image/webp"] : ["image/png", "image/jpeg"];
        const mimeType = String(data.type || "").split(";")[0].trim().toLowerCase();
        if (controller.signal.aborted || !data.size || data.size > (profilePhoto ? 5 * 1024 * 1024 : 2_000_000) || !allowedTypes.includes(mimeType)) return;
        objectUrl = URL.createObjectURL(data);
        setResolved({ key, url: objectUrl });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResolved(null);
      });
    // Do not retain another account's blob or leak object URLs when a photo/company/preview changes.
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [key, privatePath]);

  if (!source || !source.trim()) return undefined;
  if (!isPrivateImageUrl(source)) return source;
  return resolved?.key === key ? resolved.url : undefined;
}

export const PrivateImage = observer(function PrivateImage({ src, ...props }: ImageProps) {
  const source = usePrivateImage(src);
  return <Image {...props} src={source} />;
});

export const PrivateAvatar = observer(function PrivateAvatar({ src, ...props }: AvatarProps) {
  const source = usePrivateImage(src);
  return <Avatar {...props} src={source} />;
});
