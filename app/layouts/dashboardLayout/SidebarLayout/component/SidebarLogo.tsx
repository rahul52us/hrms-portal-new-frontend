"use client";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";

import { observer } from "mobx-react-lite";
import styled, { keyframes } from "styled-components";
import { Avatar, useTheme } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import stores from "../../../../store/stores";
import { getDefaultAuthenticatedRoute } from "../../../../config/utils/roleAccess";
import { headerHeight } from "../../../../component/config/utils/variable";

/* ── animations ── */
const fadeSlide = keyframes`
  from { opacity: 0; transform: translateX(-8px); }
  to   { opacity: 1; transform: translateX(0); }
`;

/* ── component ── */
interface SidebarLogoProps {
  showBrand?: boolean;
  inDrawer?: boolean;
}

const SidebarLogo: React.FC<SidebarLogoProps> = observer(({ showBrand = false, inDrawer = false }) => {
  const router = useRouter();
  const {
    layout: { isCallapse },
    auth: { user },
  } = stores;
  const theme = useTheme();
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const accentScale = (theme.colors?.purple || {}) as Record<number, string>;
  const isSuperadmin = String(user?.role || "").trim().toLowerCase() === "superadmin";
  const companyName = user?.companyDetails?.company_name ?? (isSuperadmin ? "HRMS Platform" : "Dashboard");
  const tagLine = isSuperadmin && !user?.companyDetails?.company_name ? "Super Admin" : "Dashboard";
  const logoUrl = user?.companyDetails?.logo?.url;
  const userThemeColor = user?.companyOrg?.primaryThemeColor || user?.companyDetails?.primaryThemeColor;

  const activePrimaryColor = brandScale[500] || userThemeColor;

  const ringBackground = activePrimaryColor
    ? `linear-gradient(135deg, ${activePrimaryColor} 0%, ${brandScale[600] || activePrimaryColor} 100%)`
    : `linear-gradient(135deg, ${brandScale[600] || "#7c3aed"} 0%, ${accentScale[500] || brandScale[500] || "#a855f7"} 50%, ${brandScale[400] || "#6366f1"} 100%)`;
    
  const ringShadow = activePrimaryColor
    ? `0 0 0 2px ${activePrimaryColor}40, 0 4px 12px ${activePrimaryColor}4D`
    : `0 0 0 2px ${(brandScale[500] || "#7c3aed")}40, 0 4px 12px ${(accentScale[500] || brandScale[500] || "#a855f7")}4D`;
    
  const ringHoverShadow = activePrimaryColor
    ? `0 0 0 3px ${activePrimaryColor}66, 0 10px 24px ${activePrimaryColor}80`
    : `0 0 0 3px ${(accentScale[500] || brandScale[500] || "#a855f7")}66, 0 10px 24px ${(accentScale[500] || brandScale[500] || "#a855f7")}80`;
    
  const accentLineBackground = activePrimaryColor
    ? `linear-gradient(90deg, transparent, ${activePrimaryColor}99 30%, ${activePrimaryColor}99 70%, transparent)`
    : `linear-gradient(90deg, transparent, ${(accentScale[500] || brandScale[500] || "#a855f7")}99 30%, ${(brandScale[400] || "#6366f1")}99 70%, transparent)`;

  const initials = companyName
    .split(" ")
    .slice(0, 2)
    .map((w: string) => w[0]?.toUpperCase())
    .join("");

  const shouldShowBrand = !isCallapse || showBrand || inDrawer;

  return (
    <LogoWrapper
      $height={headerHeight}
      $inDrawer={inDrawer}
      onClick={() => router.push(getDefaultAuthenticatedRoute(user))}
      role="button"
      aria-label="Go to home"
    >
      {/* Avatar / logo */}
      <AvatarRing
        $background={ringBackground}
        $boxShadow={ringShadow}
        $hoverBoxShadow={ringHoverShadow}
      >
        {logoUrl ? (
          <PrivateAvatar
            src={logoUrl}
            name={companyName}
            size="sm"
            borderRadius="10px"
            bg={brandScale[500] || "transparent"}
            style={{ objectFit: "contain" }}
          />
        ) : (
          <Monogram>{initials}</Monogram>
        )}
      </AvatarRing>

      {/* Brand text */}
      {shouldShowBrand && (
        <BrandText style={{ paddingRight: !inDrawer && showBrand ? "36px" : "0px", minWidth: 0, flex: 1 }}>
          <CompanyName $inDrawer={inDrawer}>{companyName}</CompanyName>
          <TagLine>{tagLine}</TagLine>
        </BrandText>
      )}

      {!inDrawer && <AccentLine $background={accentLineBackground} />}
    </LogoWrapper>
  );
});

export default SidebarLogo;

/* ─────────────── styled ─────────────── */

const LogoWrapper = styled.div<{ $height: string; $inDrawer?: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  height: ${({ $height, $inDrawer }) => ($inDrawer ? "auto" : $height)};
  padding: ${({ $inDrawer }) => ($inDrawer ? "0" : "0 18px")};
  cursor: pointer;
  overflow: hidden;
  flex-shrink: ${({ $inDrawer }) => ($inDrawer ? 1 : 0)};
  flex: ${({ $inDrawer }) => ($inDrawer ? "1" : "none")};
  min-width: 0;

  background: ${({ $inDrawer }) =>
    $inDrawer
      ? "transparent"
      : "linear-gradient(180deg, rgba(0, 0, 0, 0.25) 0%, rgba(0, 0, 0, 0.1) 100%)"};

  backdrop-filter: ${({ $inDrawer }) => ($inDrawer ? "none" : "blur(6px)")};

  &:hover {
    background: ${({ $inDrawer }) => ($inDrawer ? "transparent" : "rgba(255, 255, 255, 0.06)")};
    transform: ${({ $inDrawer }) => ($inDrawer ? "none" : "translateX(2px)")};
  }

  transition: all 0.2s ease;
`;

const AvatarRing = styled.div<{
  $background: string;
  $boxShadow: string;
  $hoverBoxShadow: string;
}>`
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $background }) => $background};
  box-shadow: ${({ $boxShadow }) => $boxShadow};
  transition: all 0.25s ease;

  ${LogoWrapper}:hover & {
    transform: scale(1.08);
    box-shadow: ${({ $hoverBoxShadow }) => $hoverBoxShadow};
  }
`;

const Monogram = styled.span`
  font-family: var(--font-lato), "Lato", system-ui, -apple-system, sans-serif;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: var(--sidebar-active-text, #ffffff);
`;

const BrandText = styled.div`
  display: flex;
  flex-direction: column;
  animation: ${fadeSlide} 0.25s ease both;
`;

const CompanyName = styled.h2<{ $inDrawer?: boolean }>`
  font-family: var(--font-lato), "Lato", system-ui, -apple-system, sans-serif;
  font-size: ${({ $inDrawer }) => ($inDrawer ? "16px" : "14px")};
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--sidebar-active-text, #ffffff);
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: ${({ $inDrawer }) => ($inDrawer ? "100%" : "160px")};
`;

const TagLine = styled.span`
  font-size: 10px;
  font-weight: 600;
  color: var(--sidebar-inactive-text, rgba(255, 255, 255, 0.7));
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const AccentLine = styled.div<{ $background: string }>`
  position: absolute;
  bottom: 0;
  left: 18px;
  right: 18px;
  height: 1px;
  background: ${({ $background }) => $background};
`;
