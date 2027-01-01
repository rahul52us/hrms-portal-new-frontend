"use client";

import React from "react";
import {
  Badge,
  Box,
  Flex,
  Icon,
  SimpleGrid,
  Text,
  VStack,
  useColorMode,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { FaCheck } from "react-icons/fa";
import {
  FiBell,
  FiBriefcase,
  FiHome,
  FiMoon,
  FiRotateCcw,
  FiShield,
  FiSliders,
  FiSun,
} from "react-icons/fi";
import stores from "@/app/store/stores";
import { THEME_COLOR_SWATCHES, hexToRgba } from "@/app/theme/theme";
import ColorPickerComponent from "@/app/component/common/ColorPicker/ColorPicker";
import {
  MobileCard,
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSectionHeader,
  MobileSegmentedControl,
  useMobileAppTokens,
} from "./MobilePrimitives";

const MobileThemeScreen = observer(() => {
  const {
    themeStore: { themeConfig, setThemeConfig, resetTheme, setOpenThemeDrawer },
    companyStore,
  } = stores;
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const t = useMobileAppTokens();

  const activeHex = String(themeConfig?.colors?.custom?.light?.primary || t.accent).toUpperCase();
  const companyCount = companyStore.companies?.data?.length || 0;

  return (
    <MobileScreen>
      <VStack align="stretch" spacing={4}>
        {/* Interactive Live Mini-Phone Preview */}
        <MobileCard p={5}>
          <Flex justify="space-between" align="center" mb={4}>
            <Box>
              <Text fontSize="14px" fontWeight="800" color={t.heading}>
                Live App Preview
              </Text>
              <Text fontSize="11.5px" color={t.muted}>
                Updates instantly across your mobile app
              </Text>
            </Box>
            <Badge
              bg={hexToRgba(activeHex, 0.14)}
              color={activeHex}
              borderRadius="full"
              px={2.5}
              py="3px"
              fontSize="10px"
              fontWeight="800"
              fontFamily="mono"
            >
              {activeHex}
            </Badge>
          </Flex>

          {/* Mini Phone Frame */}
          <Box
            mx="auto"
            maxW="236px"
            borderRadius="30px"
            borderWidth="6px"
            borderColor={isDark ? "#1E293B" : "#0F172A"}
            bg={t.canvasBg}
            overflow="hidden"
            boxShadow={`0 18px 36px -14px ${hexToRgba(activeHex, 0.45)}`}
          >
            {/* Status Bar Notch */}
            <Flex justify="center" pt={1.5} pb={2}>
              <Box w="56px" h="5px" borderRadius="full" bg={isDark ? "whiteAlpha.200" : "blackAlpha.200"} />
            </Flex>

            <Box px={3} pb={2.5}>
              {/* Mini Hero */}
              <Box
                p={3}
                borderRadius="16px"
                backgroundImage={t.heroGradient}
                color="white"
                mb={2.5}
              >
                <Text fontSize="8px" fontWeight="700" color="whiteAlpha.700" textTransform="uppercase">
                  Active Tenants
                </Text>
                <Text fontSize="18px" fontWeight="800" lineHeight="1.15" mt={0.5}>
                  {companyCount > 0 ? `${companyCount} ${companyCount === 1 ? "Company" : "Companies"}` : "Your Tenants"}
                </Text>
              </Box>

              {/* Mini Quick Tiles */}
              <SimpleGrid columns={4} spacing={1.5} mb={2.5}>
                {[FiBriefcase, FiShield, FiBell, FiSliders].map((Ic, i) => (
                  <Flex
                    key={i}
                    h="28px"
                    borderRadius="9px"
                    bg={i === 0 ? hexToRgba(activeHex, 0.16) : t.cardBg}
                    color={i === 0 ? activeHex : t.muted}
                    align="center"
                    justify="center"
                    borderWidth="1px"
                    borderColor={t.border}
                  >
                    <Icon as={Ic} boxSize="11px" />
                  </Flex>
                ))}
              </SimpleGrid>

              {/* Mini Floating Dock */}
              <Flex
                mt={2}
                px={2}
                py={1.5}
                borderRadius="14px"
                bg={t.dockBg}
                borderWidth="1px"
                borderColor={t.dockBorder}
                justify="space-around"
                align="center"
              >
                <Flex px={2} py={1} borderRadius="9px" bg={hexToRgba(activeHex, 0.14)} color={activeHex}>
                  <Icon as={FiHome} boxSize="11px" />
                </Flex>
                <Icon as={FiBriefcase} boxSize="11px" color={t.muted} />
                <Icon as={FiShield} boxSize="11px" color={t.muted} />
                <Icon as={FiBell} boxSize="11px" color={t.muted} />
              </Flex>
            </Box>
          </Box>
        </MobileCard>

        {/* Appearance Mode Switch */}
        <Box>
          <MobileSectionHeader title="Appearance Mode" />
          <MobileCard p={3.5}>
            <MobileSegmentedControl
              layoutId="sa-theme-mode-seg"
              value={isDark ? "dark" : "light"}
              onChange={(mode) => {
                if ((mode === "dark") !== isDark) toggleColorMode();
              }}
              options={[
                { value: "light", label: "Light Mode" },
                { value: "dark", label: "Dark Mode" },
              ]}
            />
            <Flex justify="center" gap={6} mt={3} color={t.muted} fontSize="11.5px" fontWeight="600">
              <Flex align="center" gap={1.5}>
                <Icon as={FiSun} color={!isDark ? t.accent : undefined} />
                <Text>Bright daytime</Text>
              </Flex>
              <Flex align="center" gap={1.5}>
                <Icon as={FiMoon} color={isDark ? t.accent : undefined} />
                <Text>Low-light OLED</Text>
              </Flex>
            </Flex>
          </MobileCard>
        </Box>

        {/* Accent Color Swatches */}
        <Box>
          <MobileSectionHeader
            title="Accent Color"
            actionLabel="More"
            onAction={() => setOpenThemeDrawer()}
          />
          <MobileCard p={4}>
            <SimpleGrid columns={2} spacing={2.5} role="radiogroup" aria-label="Accent color swatches">
              {THEME_COLOR_SWATCHES.map((swatch) => {
                const selected = activeHex === swatch.code;
                return (
                  <Flex
                    key={swatch.code}
                    as="button"
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    align="center"
                    gap={3}
                    p={3}
                    minH="58px"
                    borderRadius="16px"
                    bg={selected ? hexToRgba(swatch.code, 0.1) : t.subtleBg}
                    borderWidth="1.5px"
                    borderColor={selected ? swatch.code : t.border}
                    onClick={() => setThemeConfig("colors.custom.light.primary", swatch.code)}
                    _active={{ transform: "scale(0.96)" }}
                    transition="all 0.14s ease"
                  >
                    <Flex
                      w="30px"
                      h="30px"
                      borderRadius="10px"
                      bg={swatch.code}
                      align="center"
                      justify="center"
                      flexShrink={0}
                      boxShadow={selected ? `0 4px 12px ${hexToRgba(swatch.code, 0.45)}` : "none"}
                    >
                      {selected && <FaCheck color="white" size={12} />}
                    </Flex>
                    <Box textAlign="left" minW={0}>
                      <Text fontSize="12.5px" fontWeight="800" color={t.heading} noOfLines={1}>
                        {swatch.name}
                      </Text>
                      <Text fontSize="10px" fontWeight="600" color={t.muted} fontFamily="mono">
                        {swatch.code}
                      </Text>
                    </Box>
                  </Flex>
                );
              })}
            </SimpleGrid>

            <Flex mt={4} pt={3.5} borderTopWidth="1px" borderColor={t.divider} justify="space-between" align="center">
              <Text fontSize="12px" fontWeight="700" color={t.muted}>
                Pick exact hex
              </Text>
              <ColorPickerComponent />
            </Flex>
          </MobileCard>
        </Box>

        {/* Reset Action */}
        <MobileListGroup>
          <MobileListRow
            icon={FiRotateCcw}
            title="Reset to Default Theme"
            subtitle="Restore original palette and appearance"
            danger
            onClick={resetTheme}
          />
        </MobileListGroup>
      </VStack>
    </MobileScreen>
  );
});

export default MobileThemeScreen;
