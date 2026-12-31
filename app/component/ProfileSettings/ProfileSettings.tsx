"use client";

import React from "react";
import Link from "next/link";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  SimpleGrid,
  Text,
  VStack,
  useColorMode,
  useColorModeValue,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { FaCheck, FaMoon, FaSun } from "react-icons/fa";
import { FiArrowRight, FiBriefcase, FiLayers, FiLock, FiPieChart, FiRotateCcw, FiShield, FiSliders, FiUser } from "react-icons/fi";
import stores from "../../store/stores";
import { THEME_COLOR_SWATCHES, createTintedDarkGradient, hexToRgba } from "../../theme/theme";
import ColorPickerComponent from "../common/ColorPicker/ColorPicker";
import ChangePasswordModal from "@/app/layouts/dashboardLayout/HeaderLayout/component/HeaderNavbar/HeaderProfile/component/ChangePasswordModal";
import {
  V2PageHeader,
  useSuperadminV2Tokens,
} from "@/app/component/superadmin/SuperadminV2Primitives";
import MobileThemeScreen from "@/app/component/superadmin/mobile/MobileThemeScreen";
import { useIsNativeMobileApp } from "@/app/component/superadmin/mobile/useSuperadminMobile";

const ProfileSettings = observer(() => {
  const {
    auth: { user },
    themeStore: { themeConfig, setThemeConfig, resetTheme },
  } = stores;
  const { colorMode, toggleColorMode } = useColorMode();
  const isSuperadmin = String(user?.role || "").trim().toLowerCase() === "superadmin";
  const isMobileApp = useIsNativeMobileApp();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = React.useState(false);
  const t = useSuperadminV2Tokens();

  const surfaceBg = useColorModeValue(isSuperadmin ? "#FFFFFF" : "white", isSuperadmin ? "#0F172A" : "#131A26");
  const softBg = useColorModeValue(isSuperadmin ? "#F8FAFC" : "gray.50", isSuperadmin ? "rgba(255,255,255,0.04)" : "whiteAlpha.50");
  const borderColor = useColorModeValue(isSuperadmin ? "rgba(15, 23, 42, 0.09)" : "gray.200", isSuperadmin ? "rgba(255,255,255,0.09)" : "whiteAlpha.150");
  const headingColor = useColorModeValue(isSuperadmin ? "#0F172A" : "gray.900", isSuperadmin ? "#F8FAFC" : "white");
  const mutedColor = useColorModeValue(isSuperadmin ? "#64748B" : "gray.500", isSuperadmin ? "#94A3B8" : "gray.400");
  const activeHex = String(themeConfig?.colors?.custom?.light?.primary || "#1E90FF").toUpperCase();
  const previewSidebarBg = createTintedDarkGradient(activeHex, colorMode === "dark");

  if (isMobileApp) {
    return <MobileThemeScreen />;
  }

  return (
    <Box w="full" maxW={isSuperadmin ? "1520px" : "1500px"} mx="auto" minW={0}>
      <VStack spacing={{ base: 3, md: 3.5 }} align="stretch">
        {isSuperadmin ? (
          <V2PageHeader
            eyebrow="Preferences"
            titlePrefix="Theme"
            titleHighlight="Studio"
            subtitle="Choose a global appearance mode and accent palette across the portal."
            icon={FiSliders}
            actions={
              <HStack spacing={2.5} flexWrap="wrap">
                <Badge
                  bg={t.pillBg}
                  color={t.pillColor}
                  borderRadius="full"
                  px={3.5}
                  py={1.5}
                  fontSize="xs"
                  fontWeight="800"
                  fontFamily="mono"
                  whiteSpace="nowrap"
                >
                  {activeHex}
                </Badge>
                <Button
                  as={Link}
                  href="/dashboard/user-profile"
                  size="sm"
                  h="34px"
                  variant="outline"
                  colorScheme="blue"
                  leftIcon={<FiUser />}
                  rightIcon={<FiArrowRight />}
                  borderRadius="full"
                >
                  Account Profile
                </Button>
              </HStack>
            }
          />
        ) : (
          <Box
            bg={surfaceBg}
            borderRadius="2xl"
            borderWidth="1px"
            borderColor={borderColor}
            px={{ base: 4, md: 6 }}
            py={{ base: 4, md: 5 }}
            shadow="sm"
          >
            <Flex
              justify="space-between"
              align={{ base: "flex-start", sm: "center" }}
              direction={{ base: "column", sm: "row" }}
              gap={3}
            >
              <HStack spacing={{ base: 3, md: 4 }} minW={0}>
                <Flex
                  flexShrink={0}
                  w={{ base: "42px", md: "48px" }}
                  h={{ base: "42px", md: "48px" }}
                  bgGradient="linear(to-br, brand.500, purple.600)"
                  borderRadius="2xl"
                  align="center"
                  justify="center"
                  color="white"
                  boxShadow="md"
                >
                  <Icon as={FiSliders} boxSize={{ base: 5, md: 6 }} />
                </Flex>
                <Box minW={0}>
                  <Heading size={{ base: "md", md: "lg" }} fontWeight="800" color={headingColor} letterSpacing="tight">
                    Theme{" "}
                    <Box as="span" bgGradient="linear(to-r, brand.400, purple.500)" bgClip="text">
                      Customization
                    </Box>
                  </Heading>
                  <Text fontSize={{ base: "xs", md: "sm" }} color={mutedColor} mt={1} fontWeight="500">
                    Choose a global appearance mode and accent palette across the portal.
                  </Text>
                </Box>
              </HStack>

              <Badge
                colorScheme="blue"
                variant="subtle"
                borderRadius="full"
                px={3.5}
                py={1.5}
                fontSize="xs"
                fontWeight="700"
                whiteSpace="nowrap"
                flexShrink={0}
              >
                {activeHex}
              </Badge>
            </Flex>
          </Box>
        )}

        {isSuperadmin && (
          <Flex
            px={{ base: 4, md: 5 }}
            py={4}
            bg={surfaceBg}
            borderRadius="22px"
            borderWidth="1px"
            borderColor={borderColor}
            boxShadow={t.cardShadow}
            align={{ base: "flex-start", sm: "center" }}
            justify="space-between"
            direction={{ base: "column", sm: "row" }}
            gap={3}
          >
            <HStack spacing={3.5} minW={0}>
              <Avatar
                size="md"
                name={user?.name || "Super Admin"}
                bg={activeHex}
                color="white"
                flexShrink={0}
              />
              <Box minW={0}>
                <HStack spacing={2} flexWrap="wrap">
                  <Text fontSize="sm" fontWeight="800" color={headingColor} noOfLines={1}>
                    {user?.name || "Super Admin"}
                  </Text>
                  <Badge
                    colorScheme="blue"
                    variant="subtle"
                    borderRadius="full"
                    px={2.5}
                    py={0.5}
                    fontSize="10px"
                    fontWeight="800"
                    textTransform="uppercase"
                  >
                    {String(user?.role || "superadmin")}
                  </Badge>
                </HStack>
                <Text fontSize="xs" color={mutedColor} mt={0.5} noOfLines={1}>
                  {user?.username || user?.email || "Super Admin"} · Update name, email, or change password in Account Profile.
                </Text>
              </Box>
            </HStack>
            <HStack spacing={2.5} flexShrink={0} w={{ base: "full", sm: "auto" }} flexWrap="wrap">
              <Button
                size="sm"
                h="36px"
                variant="outline"
                borderRadius="full"
                leftIcon={<FiLock />}
                onClick={() => setIsChangePasswordOpen(true)}
                flex={{ base: 1, sm: "0 0 auto" }}
              >
                Change Password
              </Button>
              <Button
                as={Link}
                href="/dashboard/user-profile"
                size="sm"
                h="36px"
                colorScheme="blue"
                variant="subtle"
                borderRadius="full"
                rightIcon={<FiArrowRight />}
                flex={{ base: 1, sm: "0 0 auto" }}
              >
                Open My Profile
              </Button>
            </HStack>
          </Flex>
        )}

        <ChangePasswordModal
          isOpen={isChangePasswordOpen}
          onClose={() => setIsChangePasswordOpen(false)}
        />

        <Grid templateColumns={{ base: "1fr", xl: isSuperadmin ? "1.2fr 0.8fr" : "1fr" }} gap={{ base: 3, md: 3.5 }} alignItems="start">
          <Box
            w="100%"
            p={{ base: 4, md: 5 }}
            bg={surfaceBg}
            borderRadius={isSuperadmin ? "22px" : "2xl"}
            borderWidth="1px"
            borderColor={borderColor}
            boxShadow={isSuperadmin ? t.cardShadow : "sm"}
          >
            <VStack align="stretch" spacing={{ base: 3.5, md: 4 }}>
              <Flex
                justify="space-between"
                align={{ base: "flex-start", sm: "center" }}
                direction={{ base: "column", sm: "row" }}
                gap={3}
                p={4}
                bg={softBg}
                borderRadius="16px"
                borderWidth="1px"
                borderColor={borderColor}
              >
                <Box>
                  <Text fontSize="sm" fontWeight="800" color={headingColor}>
                    Theme Mode
                  </Text>
                  <Text fontSize="xs" color={mutedColor} mt={0.5}>
                    Switch between dark and light portal surfaces.
                  </Text>
                </Box>
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="xl"
                  leftIcon={colorMode === "dark" ? <FaSun /> : <FaMoon />}
                  onClick={toggleColorMode}
                >
                  {colorMode === "dark" ? "Light Mode" : "Dark Mode"}
                </Button>
              </Flex>

              <Box>
                <Box mb={3}>
                  <Text fontSize="sm" fontWeight="800" color={headingColor}>
                    Theme Color
                  </Text>
                  <Text fontSize="xs" color={mutedColor}>
                    Select a primary accent color applied globally across the sidebar, header, and panels.
                  </Text>
                </Box>

                <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
                  {THEME_COLOR_SWATCHES.map((swatch) => {
                    const selected = activeHex === swatch.code;
                    return (
                      <Box
                        key={swatch.code}
                        as="button"
                        type="button"
                        p={{ base: 2.5, sm: 3 }}
                        borderRadius="14px"
                        bg={softBg}
                        borderWidth="1.5px"
                        borderColor={selected ? swatch.code : borderColor}
                        boxShadow={selected ? `0 0 0 3px ${hexToRgba(swatch.code, 0.2)}` : "none"}
                        onClick={() => setThemeConfig("colors.custom.light.primary", swatch.code)}
                        transition="all 0.15s ease"
                        _hover={{ borderColor: swatch.code, transform: "translateY(-1px)" }}
                        minW={0}
                      >
                        <Flex align="center" gap={{ base: 2, sm: 3 }} minW={0}>
                          <Flex
                            w={{ base: "26px", sm: "32px" }}
                            h="24px"
                            borderRadius="lg"
                            bg={swatch.code}
                            align="center"
                            justify="center"
                            border={selected ? "2px solid white" : "none"}
                            flexShrink={0}
                          >
                            {selected && <FaCheck color="white" size={11} />}
                          </Flex>
                          <Text fontSize="xs" fontWeight="700" color={headingColor} textAlign="left" lineHeight="1.2">
                            {swatch.name}
                          </Text>
                        </Flex>
                      </Box>
                    );
                  })}
                </SimpleGrid>
              </Box>

              <Flex justify="space-between" align="center" gap={3} flexWrap="wrap" pt={3} borderTopWidth="1px" borderColor={borderColor}>
                <ColorPickerComponent />
                <Button
                  size="sm"
                  variant="outline"
                  colorScheme="red"
                  leftIcon={<FiRotateCcw />}
                  borderRadius="xl"
                  onClick={resetTheme}
                >
                  Reset to Default
                </Button>
              </Flex>
            </VStack>
          </Box>

          {/* Live Portal Theme Preview Studio (Super Admin V2.0) */}
          {isSuperadmin && (
            <Box
              bg={surfaceBg}
              borderRadius="22px"
              borderWidth="1px"
              borderColor={borderColor}
              boxShadow={t.cardShadow}
              overflow="hidden"
            >
              <Flex px={5} py={4} borderBottomWidth="1px" borderColor={borderColor} justify="space-between" align="center">
                <Box>
                  <Text fontSize="sm" fontWeight="800" color={headingColor}>
                    Live Workspace Preview
                  </Text>
                  <Text fontSize="xs" color={mutedColor}>
                    Real-time preview of your active palette &amp; mode
                  </Text>
                </Box>
                <Badge borderRadius="full" px={2.5} py={0.5} fontSize="10px" fontWeight="800" bg={hexToRgba(activeHex, 0.14)} color={activeHex}>
                  {colorMode.toUpperCase()}
                </Badge>
              </Flex>

              <Box p={5}>
                <Grid templateColumns="110px 1fr" borderRadius="16px" overflow="hidden" borderWidth="1px" borderColor={borderColor} minH="235px">
                  {/* Mini Sidebar */}
                  <VStack p={3} spacing={2} align="stretch" bgImage={previewSidebarBg} color="white">
                    <HStack spacing={1.5} pb={2} borderBottomWidth="1px" borderColor="whiteAlpha.200">
                      <Box w="18px" h="18px" borderRadius="md" bg={activeHex} />
                      <Text fontSize="10px" fontWeight="800" noOfLines={1}>HRMS</Text>
                    </HStack>
                    <HStack spacing={1.5} px={2} py={1.5} borderRadius="lg" bg="whiteAlpha.200" borderLeft="2px solid" borderColor={activeHex}>
                      <Icon as={FiPieChart} boxSize="11px" />
                      <Text fontSize="10px" fontWeight="700">Overview</Text>
                    </HStack>
                    <HStack spacing={1.5} px={2} py={1.5} opacity={0.7}>
                      <Icon as={FiBriefcase} boxSize="11px" />
                      <Text fontSize="10px">Companies</Text>
                    </HStack>
                    <HStack spacing={1.5} px={2} py={1.5} opacity={0.7}>
                      <Icon as={FiShield} boxSize="11px" />
                      <Text fontSize="10px">Access</Text>
                    </HStack>
                  </VStack>

                  {/* Mini Canvas */}
                  <VStack p={3.5} spacing={3} align="stretch" bg={t.canvasBg} justify="space-between">
                    <Box p={3} borderRadius="xl" bg={t.heroBg} color="white">
                      <Text fontSize="9px" fontWeight="800" opacity={0.75} textTransform="uppercase">Theme Preview</Text>
                      <Text fontSize="xs" fontWeight="800">Command Center</Text>
                    </Box>
                    <SimpleGrid columns={2} spacing={2.5}>
                      <Box p={3} borderRadius="xl" bg={surfaceBg} borderWidth="1px" borderColor={borderColor}>
                        <Icon as={FiLayers} boxSize="13px" color={activeHex} />
                        <Text fontSize="sm" fontWeight="800" color={headingColor} mt={1.5} lineHeight="1.1">10</Text>
                        <Text fontSize="10px" fontWeight="600" color={mutedColor} mt={1} lineHeight="1.2">Tenants</Text>
                      </Box>
                      <Box p={3} borderRadius="xl" bg={surfaceBg} borderWidth="1px" borderColor={borderColor}>
                        <Text fontSize="10px" fontWeight="700" color={mutedColor} lineHeight="1.2">Primary Action</Text>
                        <Box mt={2.5} px={2.5} py={1.5} borderRadius="full" bg={activeHex} color="white" fontSize="9px" fontWeight="800" textAlign="center">
                          Save Theme
                        </Box>
                      </Box>
                    </SimpleGrid>
                  </VStack>
                </Grid>
              </Box>
            </Box>
          )}
        </Grid>
      </VStack>
    </Box>
  );
});

export default ProfileSettings;
