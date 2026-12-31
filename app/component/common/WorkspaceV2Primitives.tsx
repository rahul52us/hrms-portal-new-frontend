"use client";

import React from "react";
import {
  Badge,
  Box,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Text,
  useColorModeValue,
  useTheme,
} from "@chakra-ui/react";
import { FiArrowLeft } from "react-icons/fi";
import { hexToRgba, mixHexColors } from "@/app/theme/theme";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

/**
 * Shared Bento V2 design tokens derived from the active Chakra theme scale.
 */
export function useWorkspaceV2Tokens() {
  const theme = useTheme();
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const accentHex = brandScale[500] || "#2563EB";
  const accentLightHex = brandScale[400] || "#60A5FA";
  const accentDarkHex = brandScale[700] || "#1D4ED8";

  const canvasBg = useColorModeValue("#F1F5F9", "#060A14");
  const surfaceBg = useColorModeValue("#FFFFFF", "#0F172A");
  const elevatedBg = useColorModeValue("#FFFFFF", "#162033");
  const subtleSurfaceBg = useColorModeValue("#F8FAFC", "rgba(255, 255, 255, 0.04)");
  const hoverSurfaceBg = useColorModeValue("#F1F5F9", "rgba(255, 255, 255, 0.07)");
  const borderColor = useColorModeValue("#E2E8F0", "rgba(255, 255, 255, 0.09)");
  const subtleBorderColor = useColorModeValue("#F1F5F9", "rgba(255, 255, 255, 0.06)");
  const headingColor = useColorModeValue("#0F172A", "#F8FAFC");
  const bodyColor = useColorModeValue("#334155", "#CBD5E1");
  const mutedColor = useColorModeValue("#64748B", "#94A3B8");
  const tableHeadBg = useColorModeValue("#F8FAFC", "#0B1220");

  const cardShadow = useColorModeValue(
    "0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 20px -8px rgba(15, 23, 42, 0.07)",
    "0 6px 24px -6px rgba(0, 0, 0, 0.5)"
  );
  const hoverShadow = useColorModeValue(
    "0 12px 28px -10px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.04)",
    "0 16px 36px -8px rgba(0, 0, 0, 0.68)"
  );

  const heroBg = `linear-gradient(135deg, ${mixHexColors(accentHex, "#0B1120", 0.84)} 0%, ${mixHexColors(accentHex, "#111827", 0.72)} 55%, ${mixHexColors("#7C3AED", "#0F172A", 0.65)} 100%)`;
  const heroGlowBg = `radial-gradient(circle at 88% 15%, ${hexToRgba(accentLightHex, 0.25)} 0%, transparent 46%)`;

  const heroMeshBg = useColorModeValue(
    `radial-gradient(circle at 96% 8%, ${hexToRgba(accentHex, 0.09)} 0%, transparent 45%)`,
    `radial-gradient(circle at 96% 8%, ${hexToRgba(accentHex, 0.18)} 0%, transparent 48%)`
  );
  const headerGlassBg = useColorModeValue(
    "rgba(255, 255, 255, 0.88)",
    "rgba(10, 15, 28, 0.88)"
  );
  const pillBg = useColorModeValue(hexToRgba(accentHex, 0.1), hexToRgba(accentHex, 0.2));
  const pillColor = useColorModeValue(accentDarkHex, accentLightHex);
  const heroIconShadow = `0 8px 20px -6px ${hexToRgba(accentHex, 0.45)}`;

  return {
    accentHex,
    accentLightHex,
    accentDarkHex,
    canvasBg,
    surfaceBg,
    elevatedBg,
    subtleSurfaceBg,
    hoverSurfaceBg,
    borderColor,
    subtleBorderColor,
    headingColor,
    bodyColor,
    mutedColor,
    tableHeadBg,
    cardShadow,
    hoverShadow,
    heroBg,
    heroGlowBg,
    heroMeshBg,
    headerGlassBg,
    pillBg,
    pillColor,
    heroIconShadow,
  };
}

export interface V2PageHeaderProps {
  titlePrefix: string;
  titleHighlight: string;
  subtitle?: string;
  eyebrow?: string;
  icon?: React.ElementType;
  showBackButton?: boolean;
  onBack?: () => void;
  avatarNode?: React.ReactNode;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  bottomStrip?: React.ReactNode;
  accentGradient?: string;
}

/**
 * Compact Bento V2 header card with theme-synced accent bar, icon tile, badges, and right-aligned actions.
 */
export const V2PageHeader: React.FC<V2PageHeaderProps> = ({
  titlePrefix,
  titleHighlight,
  subtitle,
  eyebrow,
  icon,
  showBackButton = false,
  onBack,
  avatarNode,
  badges,
  actions,
  bottomStrip,
}) => {
  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const backBtnBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const backBtnHoverBg = useColorModeValue("gray.200", "whiteAlpha.200");
  const highlightGradient = `linear(to-r, ${t.accentHex}, #7C3AED)`;

  if (isHrMobile) {
    if (!showBackButton && !badges && !actions && !bottomStrip) {
      return null;
    }

    return (
      <Box w="full" minW={0}>
        {(showBackButton || badges || actions) && (
          <Flex
            align="center"
            justify={showBackButton || badges ? "space-between" : "flex-start"}
            gap={2}
            wrap="wrap"
            w="full"
            minW={0}
          >
            {(showBackButton || badges) && (
              <Flex align="center" gap={2} wrap="wrap" minW={0}>
                {showBackButton && (
                  <IconButton
                    aria-label="Go back"
                    icon={<FiArrowLeft />}
                    size="sm"
                    w="36px"
                    h="36px"
                    minW="36px"
                    borderRadius="full"
                    bg={t.surfaceBg}
                    borderWidth="1px"
                    borderColor={t.borderColor}
                    boxShadow={t.cardShadow}
                    onClick={onBack}
                    flexShrink={0}
                  />
                )}
                {badges}
              </Flex>
            )}
            {actions && (
              <Flex
                gap={2}
                wrap="wrap"
                align="center"
                w="full"
                minW={0}
                sx={{
                  "& > div, & > .chakra-stack": {
                    flexWrap: "wrap",
                    width: "100%",
                  },
                }}
              >
                {actions}
              </Flex>
            )}
          </Flex>
        )}
        {bottomStrip && (
          <Box
            mt={2.5}
            bg={t.surfaceBg}
            borderWidth="1px"
            borderColor={t.borderColor}
            borderRadius="18px"
            p={3}
            boxShadow={t.cardShadow}
          >
            {bottomStrip}
          </Box>
        )}
      </Box>
    );
  }

  return (
    <Box
      position="relative"
      overflow="hidden"
      bg={t.surfaceBg}
      backgroundImage={t.heroMeshBg}
      borderWidth="1px"
      borderColor={t.borderColor}
      borderRadius={{ base: "16px", md: "18px" }}
      px={{ base: 4, md: 5 }}
      py={{ base: 3.5, md: 4 }}
      boxShadow={t.cardShadow}
      w="full"
      minW={0}
    >
      <Flex
        direction={{ base: "column", lg: "row" }}
        justify="space-between"
        align={{ base: "stretch", lg: "center" }}
        gap={{ base: 3, lg: 4 }}
      >
        <HStack spacing={{ base: 3, md: 3.5 }} align="center" minW={0} flex="1">
          {showBackButton && (
            <IconButton
              aria-label="Go back"
              icon={<FiArrowLeft />}
              variant="ghost"
              size="sm"
              w="34px"
              h="34px"
              minW="34px"
              borderRadius="lg"
              bg={backBtnBg}
              _hover={{ bg: backBtnHoverBg, transform: "translateX(-1px)" }}
              transition="all 0.15s ease"
              onClick={onBack}
              flexShrink={0}
            />
          )}

          {avatarNode ? (
            <Box flexShrink={0}>{avatarNode}</Box>
          ) : icon ? (
            <Flex
              flexShrink={0}
              w={{ base: "40px", md: "42px" }}
              h={{ base: "40px", md: "42px" }}
              borderRadius="12px"
              bgGradient={`linear(135deg, ${t.accentHex}, #7C3AED)`}
              align="center"
              justify="center"
              color="white"
              boxShadow={t.heroIconShadow}
            >
              <Icon as={icon} boxSize="18px" />
            </Flex>
          ) : null}

          <Box minW={0} flex="1">
            <Flex align="center" gap={2} flexWrap="wrap">
              <Heading
                as="h1"
                fontSize={{ base: "lg", md: "xl" }}
                fontWeight="800"
                letterSpacing="-0.02em"
                color={t.headingColor}
                lineHeight="1.2"
              >
                {titlePrefix}{" "}
                {titleHighlight ? (
                  <Box as="span" bgGradient={highlightGradient} bgClip="text">
                    {titleHighlight}
                  </Box>
                ) : null}
              </Heading>
              {eyebrow && (
                <Badge
                  bg={t.pillBg}
                  color={t.pillColor}
                  borderRadius="full"
                  px={2.5}
                  py={0.5}
                  fontSize="10px"
                  fontWeight="800"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  display={{ base: "none", sm: "inline-flex" }}
                >
                  {eyebrow}
                </Badge>
              )}
            </Flex>

            {subtitle && (
              <Text
                mt={0.5}
                fontSize={{ base: "xs", md: "13px" }}
                color={t.mutedColor}
                fontWeight="500"
                lineHeight="1.4"
              >
                {subtitle}
              </Text>
            )}

            {badges && (
              <Flex mt={2} gap={2} flexWrap="wrap" align="center">
                {badges}
              </Flex>
            )}
          </Box>
        </HStack>

        {actions && (
          <Flex
            gap={2}
            wrap="wrap"
            align="center"
            w={{ base: "full", lg: "auto" }}
            justify={{ base: "flex-start", lg: "flex-end" }}
            flexShrink={0}
          >
            {actions}
          </Flex>
        )}
      </Flex>

      {bottomStrip && (
        <Box
          mt={3.5}
          pt={3}
          borderTopWidth="1px"
          borderColor={t.subtleBorderColor}
        >
          {bottomStrip}
        </Box>
      )}
    </Box>
  );
};

export interface V2StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon: React.ElementType;
  accent?: "blue" | "purple" | "teal" | "orange" | "cyan" | "green";
  badgeText?: string;
  progressValue?: number;
}

const ACCENT_MAP: Record<
  NonNullable<V2StatCardProps["accent"]>,
  {
    gradient: string;
    softGlow: string;
    iconBg: string;
    hoverBorder: string;
  }
> = {
  blue: {
    gradient: "linear(to-r, #2563EB, #06B6D4)",
    softGlow: "rgba(37, 99, 235, 0.12)",
    iconBg: "linear(135deg, #2563EB, #3B82F6)",
    hoverBorder: "blue.400",
  },
  purple: {
    gradient: "linear(to-r, #7C3AED, #EC4899)",
    softGlow: "rgba(124, 58, 237, 0.12)",
    iconBg: "linear(135deg, #7C3AED, #A855F7)",
    hoverBorder: "purple.400",
  },
  teal: {
    gradient: "linear(to-r, #0D9488, #10B981)",
    softGlow: "rgba(13, 148, 136, 0.12)",
    iconBg: "linear(135deg, #0D9488, #14B8A6)",
    hoverBorder: "teal.400",
  },
  orange: {
    gradient: "linear(to-r, #EA580C, #F59E0B)",
    softGlow: "rgba(234, 88, 12, 0.12)",
    iconBg: "linear(135deg, #EA580C, #F59E0B)",
    hoverBorder: "orange.400",
  },
  cyan: {
    gradient: "linear(to-r, #0891B2, #3B82F6)",
    softGlow: "rgba(8, 145, 178, 0.12)",
    iconBg: "linear(135deg, #0891B2, #06B6D4)",
    hoverBorder: "cyan.400",
  },
  green: {
    gradient: "linear(to-r, #16A34A, #10B981)",
    softGlow: "rgba(22, 163, 74, 0.12)",
    iconBg: "linear(135deg, #16A34A, #22C55E)",
    hoverBorder: "green.400",
  },
};

/**
 * Compact Bento KPI stat card with tabular numerals, icon tile, optional progress meter, and badge.
 */
export const V2StatCard: React.FC<V2StatCardProps> = ({
  label,
  value,
  detail,
  icon,
  accent = "blue",
  badgeText,
  progressValue,
}) => {
  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const palette = ACCENT_MAP[accent];
  const displayValue =
    typeof value === "number" ? value.toLocaleString() : value;
  const isLongText = typeof displayValue === "string" && displayValue.length > 8;

  if (isHrMobile) {
    return (
      <Box
        position="relative"
        overflow="hidden"
        bg={t.surfaceBg}
        borderWidth="1px"
        borderColor={t.borderColor}
        borderRadius="18px"
        p={3}
        h="full"
        display="flex"
        flexDirection="column"
        justifyContent="space-between"
        boxShadow={t.cardShadow}
        minW={0}
      >
        <Flex align="center" justify="space-between" gap={1.5} mb={2}>
          <Flex
            flexShrink={0}
            w="28px"
            h="28px"
            borderRadius="9px"
            align="center"
            justify="center"
            bgGradient={palette.iconBg}
            color="white"
            boxShadow="sm"
          >
            <Icon as={icon} boxSize="14px" />
          </Flex>
          {badgeText && (
            <Badge
              colorScheme={accent}
              variant="subtle"
              borderRadius="full"
              px={1.5}
              py="1px"
              fontSize="8.5px"
              fontWeight="800"
              flexShrink={0}
            >
              {badgeText}
            </Badge>
          )}
        </Flex>
        <Box minW={0}>
          <Text
            fontSize={isLongText ? "15px" : "20px"}
            fontWeight="800"
            color={t.headingColor}
            letterSpacing="-0.025em"
            lineHeight="1.05"
            sx={{ fontVariantNumeric: "tabular-nums" }}
            noOfLines={1}
          >
            {displayValue}
          </Text>
          <Text
            mt={1}
            fontSize="10px"
            fontWeight="700"
            color={t.mutedColor}
            lineHeight="1.2"
            noOfLines={1}
          >
            {label}
          </Text>
        </Box>
        {typeof progressValue === "number" && (
          <Box w="full" h="3.5px" borderRadius="full" bg={t.subtleSurfaceBg} overflow="hidden" mt={2}>
            <Box
              h="full"
              w={`${Math.max(0, Math.min(100, progressValue))}%`}
              bgGradient={palette.gradient}
              borderRadius="full"
            />
          </Box>
        )}
      </Box>
    );
  }

  return (
    <Box
      position="relative"
      overflow="hidden"
      bg={t.surfaceBg}
      borderWidth="1px"
      borderColor={t.borderColor}
      borderRadius="16px"
      p={{ base: 3, md: 4 }}
      h="full"
      display="flex"
      flexDirection="column"
      justifyContent="space-between"
      boxShadow={t.cardShadow}
      transition="all 0.2s cubic-bezier(0.22, 1, 0.36, 1)"
      _hover={{
        transform: "translateY(-2px)",
        boxShadow: t.hoverShadow,
        borderColor: palette.hoverBorder,
      }}
      minW={0}
    >
      <Flex justify="space-between" align="center" gap={{ base: 2, md: 3 }}>
        <Box minW={0} flex="1">
          <Text
            fontSize={{ base: "9.5px", md: "10px" }}
            fontWeight="800"
            color={t.mutedColor}
            textTransform="uppercase"
            letterSpacing={{ base: "0.03em", md: "0.08em" }}
            lineHeight="1.25"
            wordBreak="normal"
            overflowWrap="normal"
          >
            {label}
          </Text>
          <Text
            mt={1}
            fontSize={isLongText ? { base: "md", md: "lg" } : { base: "xl", md: "2xl" }}
            fontWeight="800"
            color={t.headingColor}
            letterSpacing="-0.025em"
            lineHeight="1.1"
            sx={{ fontVariantNumeric: "tabular-nums" }}
            noOfLines={1}
          >
            {displayValue}
          </Text>
        </Box>

        <Flex
          flexShrink={0}
          w={{ base: "32px", md: "38px" }}
          h={{ base: "32px", md: "38px" }}
          borderRadius={{ base: "10px", md: "12px" }}
          align="center"
          justify="center"
          bgGradient={palette.iconBg}
          color="white"
          boxShadow="sm"
        >
          <Icon as={icon} boxSize={{ base: "15px", md: "18px" }} />
        </Flex>
      </Flex>

      {(detail || badgeText || typeof progressValue === "number") && (
        <Box mt={3}>
          {typeof progressValue === "number" && (
            <Box
              w="full"
              h="4px"
              borderRadius="full"
              bg={t.subtleSurfaceBg}
              overflow="hidden"
              mb={2}
            >
              <Box
                h="full"
                w={`${Math.max(0, Math.min(100, progressValue))}%`}
                bgGradient={palette.gradient}
                borderRadius="full"
                transition="width 0.4s ease"
              />
            </Box>
          )}
          <Flex
            pt={2}
            borderTopWidth="1px"
            borderColor={t.subtleBorderColor}
            justify="space-between"
            align="center"
            gap={2}
          >
            {detail ? (
              <Text fontSize="11px" fontWeight="600" color={t.mutedColor} lineHeight="1.3">
                {detail}
              </Text>
            ) : <Box />}
            {badgeText && (
              <Badge
                colorScheme={accent}
                variant="subtle"
                borderRadius="full"
                px={2}
                py={0.5}
                fontSize="9px"
                fontWeight="800"
                flexShrink={0}
              >
                {badgeText}
              </Badge>
            )}
          </Flex>
        </Box>
      )}
    </Box>
  );
};

export interface V2SectionCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ElementType;
  action?: React.ReactNode;
  children: React.ReactNode;
  p?: any;
}

/**
 * Bento section card with subtle icon header and consistent surface framing.
 */
export const V2SectionCard: React.FC<V2SectionCardProps> = ({
  title,
  subtitle,
  icon,
  action,
  children,
  p = { base: 4, md: 5 },
}) => {
  const t = useWorkspaceV2Tokens();

  return (
    <Box
      bg={t.surfaceBg}
      borderWidth="1px"
      borderColor={t.borderColor}
      borderRadius="18px"
      p={p}
      boxShadow={t.cardShadow}
      minW={0}
    >
      <Flex
        align={{ base: "flex-start", sm: "center" }}
        justify="space-between"
        gap={3}
        mb={3.5}
        flexWrap="wrap"
      >
        <HStack spacing={3} minW={0}>
          {icon && (
            <Flex
              w="34px"
              h="34px"
              borderRadius="10px"
              bg={t.pillBg}
              color={t.pillColor}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon as={icon} boxSize="16px" />
            </Flex>
          )}
          <Box minW={0}>
            <Text fontSize="sm" fontWeight="800" color={t.headingColor} letterSpacing="-0.01em">
              {title}
            </Text>
            {subtitle && (
              <Text fontSize="xs" color={t.mutedColor} mt={0.5} lineHeight="1.4">
                {subtitle}
              </Text>
            )}
          </Box>
        </HStack>
        {action}
      </Flex>
      {children}
    </Box>
  );
};
