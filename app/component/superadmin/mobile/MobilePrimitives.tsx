"use client";

import React from "react";
import {
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerOverlay,
  Flex,
  Icon,
  IconButton,
  Input,
  Text,
  useColorMode,
  useColorModeValue,
  useTheme,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { FiChevronRight, FiSearch, FiX } from "react-icons/fi";
import { hexToRgba, mixHexColors } from "@/app/theme/theme";
import { MOBILE_DOCK_CLEARANCE, MOBILE_FAB_BOTTOM_OFFSET } from "./useSuperadminMobile";

const MotionBox = motion.create(Box);

/**
 * Dedicated native mobile design tokens derived from the active theme accent.
 * Designed for crisp contrast, elevated surfaces, and tactile Android APK polish.
 */
export function useMobileAppTokens() {
  const theme = useTheme();
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;

  const accent = brandScale[500] || "#2563EB";
  const accentDark = brandScale[700] || mixHexColors(accent, "#0F172A", 0.35);
  const accentLight = brandScale[400] || mixHexColors(accent, "#FFFFFF", 0.25);

  const canvasBg = useColorModeValue("#F3F5F9", "#070B14");
  const cardBg = useColorModeValue("#FFFFFF", "#101726");
  const cardElevatedBg = useColorModeValue("#FFFFFF", "#151F33");
  const subtleBg = useColorModeValue("#F1F4F9", "rgba(255, 255, 255, 0.05)");
  const pressedBg = useColorModeValue("#E8EDF5", "rgba(255, 255, 255, 0.09)");
  const border = useColorModeValue("rgba(15, 23, 42, 0.07)", "rgba(255, 255, 255, 0.08)");
  const divider = useColorModeValue("rgba(15, 23, 42, 0.06)", "rgba(255, 255, 255, 0.07)");

  const heading = useColorModeValue("#0B1220", "#F8FAFC");
  const body = useColorModeValue("#334155", "#CBD5E1");
  const muted = useColorModeValue("#64748B", "#8E9CB2");

  const glassHeader = useColorModeValue("rgba(243, 245, 249, 0.86)", "rgba(7, 11, 20, 0.84)");
  const dockBg = useColorModeValue("rgba(255, 255, 255, 0.92)", "rgba(16, 23, 38, 0.92)");
  const dockBorder = useColorModeValue("rgba(15, 23, 42, 0.08)", "rgba(255, 255, 255, 0.11)");
  const dockShadow = useColorModeValue(
    "0 14px 36px -10px rgba(15, 23, 42, 0.22), 0 2px 10px -2px rgba(15, 23, 42, 0.06)",
    "0 18px 42px -10px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.07)"
  );

  const cardShadow = useColorModeValue(
    "0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -14px rgba(15, 23, 42, 0.12)",
    "0 10px 28px -14px rgba(0, 0, 0, 0.65)"
  );

  const accentSoftBg = useColorModeValue(hexToRgba(accent, 0.11), hexToRgba(accent, 0.2));
  const accentSoftText = useColorModeValue(accentDark, accentLight);
  const accentGradient = `linear-gradient(135deg, ${accent} 0%, ${mixHexColors(accent, "#7C3AED", 0.48)} 100%)`;
  const heroGradient = isDark
    ? `linear-gradient(145deg, ${mixHexColors(accent, "#0B1120", 0.62)} 0%, #0D1426 56%, ${mixHexColors("#6D28D9", "#0B1120", 0.7)} 100%)`
    : `linear-gradient(145deg, ${mixHexColors(accent, "#0B1220", 0.34)} 0%, ${mixHexColors(accent, "#1E293B", 0.42)} 58%, ${mixHexColors("#7C3AED", "#1E1B4B", 0.38)} 100%)`;

  return {
    isDark,
    accent,
    accentDark,
    accentLight,
    accentSoftBg,
    accentSoftText,
    accentGradient,
    heroGradient,
    canvasBg,
    cardBg,
    cardElevatedBg,
    subtleBg,
    pressedBg,
    border,
    divider,
    heading,
    body,
    muted,
    glassHeader,
    dockBg,
    dockBorder,
    dockShadow,
    cardShadow,
  };
}

/**
 * Animated screen wrapper with consistent horizontal gutters and bottom dock clearance.
 */
export const MobileScreen: React.FC<{
  children: React.ReactNode;
  pb?: string | number;
  px?: any;
  pt?: any;
  maxW?: any;
}> = ({
  children,
  pb = MOBILE_DOCK_CLEARANCE,
  px = { base: 4, md: 6 },
  pt = 2,
  maxW = { base: "640px", md: "820px", lg: "960px" },
}) => (
  <MotionBox
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    w="full"
    maxW={maxW}
    mx="auto"
    px={px}
    pt={pt}
    pb={pb}
    minW={0}
  >
    {children}
  </MotionBox>
);

/**
 * Elevated rounded native card container.
 */
export const MobileCard: React.FC<{
  children: React.ReactNode;
  p?: any;
  radius?: string;
  onClick?: () => void;
  bg?: string;
  borderColor?: string;
  overflow?: any;
  mb?: any;
  mt?: any;
  position?: any;
}> = ({ children, p = 4, radius = "22px", onClick, bg, borderColor, overflow = "hidden", mb, mt, position }) => {
  const t = useMobileAppTokens();
  const interactive = Boolean(onClick);
  return (
    <Box
      bg={bg || t.cardBg}
      borderWidth="1px"
      borderColor={borderColor || t.border}
      borderRadius={radius}
      p={p}
      boxShadow={t.cardShadow}
      overflow={overflow}
      mb={mb}
      mt={mt}
      position={position}
      cursor={interactive ? "pointer" : "default"}
      transition="transform 0.14s ease, background 0.14s ease"
      _active={interactive ? { transform: "scale(0.985)", bg: t.pressedBg } : undefined}
      onClick={onClick}
      minW={0}
    >
      {children}
    </Box>
  );
};

/**
 * Crisp native section heading with optional count pill and trailing action.
 */
export const MobileSectionHeader: React.FC<{
  title: string;
  count?: number | string;
  actionLabel?: string;
  onAction?: () => void;
  mb?: any;
  mt?: any;
}> = ({ title, count, actionLabel, onAction, mb = 2.5, mt = 0 }) => {
  const t = useMobileAppTokens();
  return (
    <Flex align="center" justify="space-between" gap={2} px={1} mb={mb} mt={mt}>
      <Flex align="center" gap={2} minW={0}>
        <Text fontSize="15px" fontWeight="800" color={t.heading} letterSpacing="-0.02em" noOfLines={1}>
          {title}
        </Text>
        {count !== undefined && (
          <Box
            px={2}
            py="2px"
            borderRadius="full"
            bg={t.subtleBg}
            fontSize="11px"
            fontWeight="800"
            color={t.muted}
            sx={{ fontVariantNumeric: "tabular-nums" }}
          >
            {count}
          </Box>
        )}
      </Flex>
      {actionLabel && onAction && (
        <Flex
          as="button"
          type="button"
          onClick={onAction}
          align="center"
          gap={0.5}
          color={t.accentSoftText}
          fontSize="12px"
          fontWeight="700"
          flexShrink={0}
          _active={{ opacity: 0.65 }}
        >
          <Text>{actionLabel}</Text>
          <Icon as={FiChevronRight} boxSize="14px" />
        </Flex>
      )}
    </Flex>
  );
};

/**
 * iOS / Material-You grouped list container with inset hairline dividers.
 */
export const MobileListGroup: React.FC<{
  children: React.ReactNode;
  mb?: any;
}> = ({ children, mb }) => {
  const t = useMobileAppTokens();
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <Box
      bg={t.cardBg}
      borderWidth="1px"
      borderColor={t.border}
      borderRadius="22px"
      boxShadow={t.cardShadow}
      overflow="hidden"
      mb={mb}
    >
      {items.map((child, idx) => (
        <React.Fragment key={idx}>
          {child}
          {idx < items.length - 1 && (
            <Box h="1px" bg={t.divider} ml="60px" mr={4} />
          )}
        </React.Fragment>
      ))}
    </Box>
  );
};

export const MobileListRow: React.FC<{
  icon?: React.ElementType;
  iconBg?: string;
  iconColor?: string;
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  onClick?: () => void;
  danger?: boolean;
}> = ({
  icon,
  iconBg,
  iconColor,
  leading,
  title,
  subtitle,
  trailing,
  showChevron = false,
  onClick,
  danger = false,
}) => {
  const t = useMobileAppTokens();
  const interactive = Boolean(onClick);
  return (
    <Flex
      as={interactive ? "button" : "div"}
      {...(interactive ? { type: "button" as const } : {})}
      w="full"
      textAlign="left"
      align="center"
      gap={3.5}
      px={4}
      py={3.5}
      minH="60px"
      cursor={interactive ? "pointer" : "default"}
      transition="background 0.12s ease"
      _active={interactive ? { bg: t.pressedBg } : undefined}
      onClick={onClick}
    >
      {leading ? (
        <Box flexShrink={0}>{leading}</Box>
      ) : icon ? (
        <Flex
          w="38px"
          h="38px"
          borderRadius="13px"
          bg={danger ? "rgba(239, 68, 68, 0.12)" : iconBg || t.accentSoftBg}
          color={danger ? "red.500" : iconColor || t.accentSoftText}
          align="center"
          justify="center"
          flexShrink={0}
        >
          <Icon as={icon} boxSize="18px" />
        </Flex>
      ) : null}

      <Box flex="1" minW={0}>
        <Text
          fontSize="14px"
          fontWeight="700"
          color={danger ? "red.500" : t.heading}
          lineHeight="1.25"
          noOfLines={2}
        >
          {title}
        </Text>
        {subtitle && (
          <Text fontSize="12px" color={t.muted} mt={0.5} lineHeight="1.35" noOfLines={2}>
            {subtitle}
          </Text>
        )}
      </Box>

      {trailing && <Box flexShrink={0}>{trailing}</Box>}
      {showChevron && (
        <Icon as={FiChevronRight} boxSize="18px" color={t.muted} flexShrink={0} />
      )}
    </Flex>
  );
};

/**
 * Native animated segmented control using framer-motion layoutId spring indicator.
 */
export function MobileSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId = "mobile-seg-pill",
  size = "md",
}: {
  options: Array<{ value: T; label: string; count?: number | string }>;
  value: T;
  onChange: (next: T) => void;
  layoutId?: string;
  size?: "sm" | "md";
}) {
  const t = useMobileAppTokens();
  const h = size === "sm" ? "36px" : "42px";

  return (
    <Flex
      position="relative"
      bg={t.subtleBg}
      borderWidth="1px"
      borderColor={t.border}
      borderRadius="16px"
      p="3px"
      w="full"
      gap="2px"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Box
            key={opt.value}
            as="button"
            type="button"
            position="relative"
            flex="1"
            minW={0}
            h={h}
            borderRadius="13px"
            onClick={() => onChange(opt.value)}
            display="flex"
            alignItems="center"
            justifyContent="center"
            gap={1.5}
            px={2}
            zIndex={1}
            _active={{ transform: "scale(0.97)" }}
            transition="transform 0.12s ease"
          >
            {active && (
              <MotionBox
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 520, damping: 36 }}
                position="absolute"
                inset={0}
                bg={t.cardElevatedBg}
                borderRadius="13px"
                boxShadow="0 2px 10px -2px rgba(15, 23, 42, 0.14)"
                borderWidth="1px"
                borderColor={t.border}
                zIndex={-1}
              />
            )}
            <Text
              fontSize={size === "sm" ? "12px" : "13px"}
              fontWeight={active ? "800" : "600"}
              color={active ? t.heading : t.muted}
              noOfLines={1}
            >
              {opt.label}
            </Text>
            {opt.count !== undefined && (
              <Box
                px="6px"
                py="1px"
                borderRadius="full"
                bg={active ? t.accentSoftBg : "transparent"}
                fontSize="10px"
                fontWeight="800"
                color={active ? t.accentSoftText : t.muted}
                sx={{ fontVariantNumeric: "tabular-nums" }}
                flexShrink={0}
              >
                {opt.count}
              </Box>
            )}
          </Box>
        );
      })}
    </Flex>
  );
}

/**
 * Full-width native 46px mobile search bar with clear trigger.
 */
export const MobileSearchBar: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  trailing?: React.ReactNode;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
}> = ({ value, onChange, placeholder = "Search...", trailing, onKeyDown }) => {
  const t = useMobileAppTokens();
  return (
    <Flex align="center" gap={2} w="full">
      <Flex
        flex="1"
        minW={0}
        align="center"
        bg={t.cardBg}
        borderWidth="1px"
        borderColor={t.border}
        borderRadius="16px"
        h="46px"
        px={3.5}
        gap={2.5}
        boxShadow={t.cardShadow}
        _focusWithin={{
          borderColor: t.accent,
          boxShadow: `0 0 0 3px ${hexToRgba(t.accent, 0.16)}`,
        }}
        transition="all 0.15s ease"
      >
        <Icon as={FiSearch} boxSize="18px" color={t.muted} flexShrink={0} />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          enterKeyHint="search"
          aria-label={placeholder}
          placeholder={placeholder}
          variant="unstyled"
          h="full"
          fontSize="14.5px"
          fontWeight="500"
          color={t.heading}
          _placeholder={{ color: t.muted }}
        />
        {value && (
          <IconButton
            aria-label="Clear search"
            icon={<FiX size={15} />}
            size="xs"
            w="24px"
            h="24px"
            minW="24px"
            borderRadius="full"
            bg={t.subtleBg}
            color={t.muted}
            onClick={() => onChange("")}
          />
        )}
      </Flex>
      {trailing}
    </Flex>
  );
};

/**
 * Tactile rounded bottom sheet with drag handle, sticky header, and safe-area padding.
 */
export const MobileBottomSheetModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxH?: string;
}> = ({ isOpen, onClose, title, subtitle, children, footer, maxH = "86dvh" }) => {
  const t = useMobileAppTokens();
  const handleBg = useColorModeValue("rgba(15, 23, 42, 0.18)", "rgba(255, 255, 255, 0.24)");

  return (
    <Drawer isOpen={isOpen} placement="bottom" onClose={onClose} closeOnEsc={true}>
      <DrawerOverlay backdropFilter="blur(6px)" bg="blackAlpha.500" />
      <DrawerContent
        bg={t.cardBg}
        borderTopRadius="28px"
        borderTopWidth="1px"
        borderColor={t.border}
        maxH={maxH}
        overflow="hidden"
        boxShadow="0 -18px 50px rgba(0, 0, 0, 0.28)"
      >
        <Box pt={2.5} pb={3} px={5} borderBottomWidth="1px" borderColor={t.divider} flexShrink={0}>
          <Box w="40px" h="4px" borderRadius="full" bg={handleBg} mx="auto" mb={3} />
          <Flex align="center" justify="space-between" gap={3}>
            <Box minW={0}>
              <Text fontSize="17px" fontWeight="800" color={t.heading} letterSpacing="-0.02em">
                {title}
              </Text>
              {subtitle && (
                <Text fontSize="12px" color={t.muted} mt={0.5} noOfLines={1}>
                  {subtitle}
                </Text>
              )}
            </Box>
            <IconButton
              aria-label="Close"
              icon={<FiX size={18} />}
              onClick={onClose}
              w="34px"
              h="34px"
              minW="34px"
              borderRadius="full"
              bg={t.subtleBg}
              color={t.heading}
              _active={{ transform: "scale(0.92)" }}
            />
          </Flex>
        </Box>

        <DrawerBody
          px={4}
          py={4}
          overflowY="auto"
          pb={footer ? 4 : "max(env(safe-area-inset-bottom, 0px), 22px)"}
          sx={{
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          {children}
        </DrawerBody>

        {footer && (
          <Box
            px={4}
            pt={3}
            pb="max(env(safe-area-inset-bottom, 0px), 16px)"
            borderTopWidth="1px"
            borderColor={t.divider}
            bg={t.cardBg}
            flexShrink={0}
          >
            {footer}
          </Box>
        )}
      </DrawerContent>
    </Drawer>
  );
};

/**
 * Floating Action Button positioned safely above the floating mobile dock.
 */
export const MobileFab: React.FC<{
  icon: React.ElementType;
  label?: string;
  onClick: () => void;
}> = ({ icon, label, onClick }) => {
  const t = useMobileAppTokens();
  return (
    <Button
      position="fixed"
      right="16px"
      bottom={MOBILE_FAB_BOTTOM_OFFSET}
      zIndex={840}
      h="52px"
      px={label ? 5 : 0}
      w={label ? "auto" : "52px"}
      minW="52px"
      borderRadius="full"
      backgroundImage={t.accentGradient}
      color="white"
      fontSize="14px"
      fontWeight="800"
      leftIcon={label ? <Icon as={icon} boxSize="18px" /> : undefined}
      boxShadow={`0 12px 26px -8px ${hexToRgba(t.accent, 0.58)}`}
      _hover={{ opacity: 0.96 }}
      _active={{ transform: "scale(0.94)" }}
      transition="transform 0.14s ease"
      onClick={onClick}
    >
      {label || <Icon as={icon} boxSize="22px" />}
    </Button>
  );
};

/**
 * Sleek app-grade empty state card.
 */
export const MobileEmptyState: React.FC<{
  icon: React.ElementType;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => {
  const t = useMobileAppTokens();
  return (
    <MobileCard p={8}>
      <Flex direction="column" align="center" textAlign="center">
        <Flex
          w="58px"
          h="58px"
          borderRadius="20px"
          bg={t.accentSoftBg}
          color={t.accentSoftText}
          align="center"
          justify="center"
          mb={3.5}
        >
          <Icon as={icon} boxSize="26px" />
        </Flex>
        <Text fontSize="16px" fontWeight="800" color={t.heading} letterSpacing="-0.02em">
          {title}
        </Text>
        <Text fontSize="13px" color={t.muted} mt={1.5} maxW="280px" lineHeight="1.45">
          {description}
        </Text>
        {actionLabel && onAction && (
          <Button
            mt={4}
            size="sm"
            h="40px"
            px={5}
            borderRadius="full"
            backgroundImage={t.accentGradient}
            color="white"
            fontWeight="700"
            onClick={onAction}
          >
            {actionLabel}
          </Button>
        )}
      </Flex>
    </MobileCard>
  );
};

/**
 * Smooth pill filter chip for horizontal carousels.
 */
export const MobileChip: React.FC<{
  label: string;
  active?: boolean;
  count?: number | string;
  onClick: () => void;
}> = ({ label, active = false, count, onClick }) => {
  const t = useMobileAppTokens();
  return (
    <Flex
      as="button"
      type="button"
      aria-pressed={active}
      onClick={onClick}
      align="center"
      gap={1.5}
      px={3.5}
      h="38px"
      minH="38px"
      borderRadius="full"
      flexShrink={0}
      whiteSpace="nowrap"
      bg={active ? t.accent : t.cardBg}
      color={active ? "white" : t.body}
      borderWidth="1px"
      borderColor={active ? t.accent : t.border}
      boxShadow={active ? `0 6px 16px -6px ${hexToRgba(t.accent, 0.55)}` : "none"}
      fontSize="12.5px"
      fontWeight={active ? "800" : "600"}
      transition="all 0.14s ease"
      _active={{ transform: "scale(0.95)" }}
    >
      <Text>{label}</Text>
      {count !== undefined && (
        <Box
          px="6px"
          py="1px"
          borderRadius="full"
          bg={active ? "rgba(255,255,255,0.24)" : t.subtleBg}
          fontSize="10.5px"
          fontWeight="800"
          sx={{ fontVariantNumeric: "tabular-nums" }}
        >
          {count}
        </Box>
      )}
    </Flex>
  );
};
