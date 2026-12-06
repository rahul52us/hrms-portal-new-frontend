"use client";

import React from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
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
import { FaCheck, FaMoon, FaPalette, FaSun } from "react-icons/fa";
import { FiRotateCcw, FiSliders } from "react-icons/fi";
import stores from "../../store/stores";
import { THEME_COLOR_SWATCHES } from "../../theme/theme";
import ColorPickerComponent from "../common/ColorPicker/ColorPicker";

const ProfileSettings = observer(() => {
  const {
    themeStore: { themeConfig, setThemeConfig, resetTheme, setOpenThemeDrawer },
  } = stores;
  const { colorMode, toggleColorMode } = useColorMode();

  const surfaceBg = useColorModeValue("white", "#131A26");
  const softBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const borderColor = useColorModeValue("gray.200", "whiteAlpha.150");
  const headingColor = useColorModeValue("gray.900", "white");
  const mutedColor = useColorModeValue("gray.500", "gray.400");
  const activeHex = String(themeConfig?.colors?.custom?.light?.primary || "#1E90FF").toUpperCase();

  return (
    <Box w="full" maxW="1500px" mx="auto" minW={0}>
      <VStack spacing={5} align="stretch">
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

        <Box
          w="100%"
          p={{ base: 4, md: 6 }}
          bg={surfaceBg}
          borderRadius="2xl"
          borderWidth="1px"
          borderColor={borderColor}
          shadow="sm"
        >
          <VStack align="stretch" spacing={6}>
            <Flex
              justify="space-between"
              align={{ base: "flex-start", sm: "center" }}
              direction={{ base: "column", sm: "row" }}
              gap={3}
              p={4}
              bg={softBg}
              borderRadius="xl"
              borderWidth="1px"
              borderColor={borderColor}
            >
              <Box>
                <Text fontSize="sm" fontWeight="700" color={headingColor}>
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
              <Flex justify="space-between" align="center" mb={3} gap={2} flexWrap="wrap">
                <Box>
                  <Text fontSize="sm" fontWeight="700" color={headingColor}>
                    Theme Color
                  </Text>
                  <Text fontSize="xs" color={mutedColor}>
                    Select a primary accent color applied globally across the sidebar, header, and panels.
                  </Text>
                </Box>
                <Button
                  size="sm"
                  variant="ghost"
                  colorScheme="blue"
                  leftIcon={<FaPalette />}
                  onClick={() => setOpenThemeDrawer()}
                >
                  Open Custom Drawer
                </Button>
              </Flex>

              <SimpleGrid columns={{ base: 2, sm: 4 }} spacing={3}>
                {THEME_COLOR_SWATCHES.map((swatch) => {
                  const selected = activeHex === swatch.code;
                  return (
                    <Box
                      key={swatch.code}
                      as="button"
                      type="button"
                      p={3}
                      borderRadius="xl"
                      bg={softBg}
                      borderWidth="1px"
                      borderColor={selected ? swatch.code : borderColor}
                      onClick={() => setThemeConfig("colors.custom.light.primary", swatch.code)}
                      transition="all 0.15s ease"
                      _hover={{ borderColor: swatch.code }}
                    >
                      <Flex align="center" gap={3}>
                        <Flex
                          w="32px"
                          h="24px"
                          borderRadius="md"
                          bg={swatch.code}
                          align="center"
                          justify="center"
                          border={selected ? "2px solid white" : "none"}
                          flexShrink={0}
                        >
                          {selected && <FaCheck color="white" size={11} />}
                        </Flex>
                        <Text fontSize="xs" fontWeight="700" color={headingColor} noOfLines={1}>
                          {swatch.name}
                        </Text>
                      </Flex>
                    </Box>
                  );
                })}
              </SimpleGrid>
            </Box>

            <Flex justify="space-between" align="center" gap={3} flexWrap="wrap" pt={2} borderTopWidth="1px" borderColor={borderColor}>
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
      </VStack>
    </Box>
  );
});

export default ProfileSettings;
