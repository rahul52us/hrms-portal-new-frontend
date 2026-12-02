import React, { useMemo } from "react";
import {
  Accordion,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Icon,
  Text,
  VStack,
  useColorMode,
  useColorModeValue,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { FiSliders } from "react-icons/fi";
import stores from "../../store/stores";
import {
  getSidebarDataByRole,
  getSidebarFooterDataByRole,
} from "../../layouts/dashboardLayout/SidebarLayout/utils/SidebarItems";
import ColorPickerComponent from "../common/ColorPicker/ColorPickerComponent";
import { DeleteIcon } from "@chakra-ui/icons";

const ProfileSettings = observer(() => {
  const {
    auth: { user },
    themeStore: { themeConfig, setSidebarColor, setSidebarColors },
  } = stores;
  const { colorMode } = useColorMode();

  const surfaceBg = useColorModeValue("white", "gray.800");
  const softBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const itemHoverBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const subtleBorder = useColorModeValue("gray.100", "whiteAlpha.100");
  const headingColor = useColorModeValue("gray.900", "white");
  const mutedColor = useColorModeValue("gray.500", "gray.400");
  const childLineColor = useColorModeValue("blue.200", "gray.600");
  const iconBadgeBg = useColorModeValue("purple.50", "whiteAlpha.100");
  const iconBadgeColor = useColorModeValue("purple.600", "purple.300");

  const visibleSidebarItems = useMemo(() => {
    const roles = user?.role
      ? Array.from(new Set([user.role, String(user.role).toLowerCase()]))
      : ["admin"];
    return [
      ...getSidebarDataByRole(roles, user),
      ...getSidebarFooterDataByRole(roles, user),
    ];
  }, [user]);

  const handleColorChange = (name: string, newColor: { light: string; dark: string }) => {
    setSidebarColor(name, newColor);
  };

  const handleResetColor = (name: string) => {
    const currentColors = { ...(themeConfig.sidebarColors || {}) };
    delete currentColors[name];
    setSidebarColors(currentColors);
  };

  const renderSidebarRow = (item: any) => {
    const currentColor = themeConfig.sidebarColors?.[item.name];
    const activePreviewColor = currentColor
      ? colorMode === "dark"
        ? currentColor.dark || currentColor.light
        : currentColor.light || currentColor.dark
      : null;

    return (
      <Box
        key={item.id}
        py={4}
        px={{ base: 3, md: 5 }}
        borderBottomWidth="1px"
        borderColor={subtleBorder}
        _hover={{ bg: itemHoverBg }}
        transition="background 0.2s"
      >
        <Flex
          direction={{ base: "column", lg: "row" }}
          align={{ base: "stretch", lg: "center" }}
          justify="space-between"
          width="100%"
          gap={5}
        >
          <VStack flex={1} minW={0} align="stretch" spacing={3}>
            <HStack spacing={3} align="center">
              <Flex
                w="36px"
                h="36px"
                borderRadius="xl"
                bg={iconBadgeBg}
                color={iconBadgeColor}
                align="center"
                justify="center"
                flexShrink={0}
                fontSize="16px"
              >
                {item.icon}
              </Flex>
              <Box minW={0} flex="1">
                <HStack spacing={2} flexWrap="wrap">
                  <Text fontWeight="700" fontSize="md" color={headingColor} noOfLines={1}>
                    {item.name}
                  </Text>
                  {currentColor && (
                    <Badge colorScheme="blue" variant="subtle" borderRadius="full" fontSize="10px">
                      Customized
                    </Badge>
                  )}
                </HStack>
                <Text fontSize="xs" color={mutedColor} mt={0.5} noOfLines={1}>
                  {item.url}
                </Text>
              </Box>
            </HStack>

            <Box
              p={3}
              borderRadius="xl"
              bg={softBg}
              borderWidth="1px"
              borderColor={subtleBorder}
            >
              <Flex align="center" justify="space-between" gap={3} flexWrap="wrap">
                <HStack spacing={2.5}>
                  <Box
                    w="16px"
                    h="16px"
                    borderRadius="full"
                    bg={activePreviewColor || "brand.500"}
                    borderWidth="2px"
                    borderColor="white"
                    boxShadow="sm"
                    flexShrink={0}
                  />
                  <Text fontSize="xs" fontWeight="600" color={mutedColor}>
                    {currentColor
                      ? `Light ${currentColor.light} · Dark ${currentColor.dark} (${colorMode === "dark" ? "Dark active" : "Light active"})`
                      : "Using platform default theme"}
                  </Text>
                </HStack>

                {currentColor && (
                  <Button
                    variant="ghost"
                    size="xs"
                    colorScheme="red"
                    borderRadius="full"
                    leftIcon={<DeleteIcon />}
                    onClick={() => handleResetColor(item.name)}
                    fontWeight="600"
                    whiteSpace="nowrap"
                  >
                    Reset to Default
                  </Button>
                )}
              </Flex>
            </Box>
          </VStack>

          <Box w={{ base: "full", lg: "380px" }} flexShrink={0}>
            <ColorPickerComponent
              label={item.name}
              color={
                currentColor || {
                  light: "#ffffff",
                  dark: "#1a202c",
                }
              }
              onChangeComplete={(color: { light: string; dark: string }) =>
                handleColorChange(item.name, color)
              }
            />
          </Box>
        </Flex>
        {item.children && item.children.length > 0 && (
          <Box pl={{ base: 3, md: 6 }} mt={4} borderLeftWidth="2px" borderColor={childLineColor}>
            <VStack align="stretch" spacing={0} width="100%">
              {item.children.map((child: any) => renderSidebarRow(child))}
            </VStack>
          </Box>
        )}
      </Box>
    );
  };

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
                bgGradient="linear(to-br, purple.500, blue.500)"
                borderRadius="2xl"
                align="center"
                justify="center"
                color="white"
                boxShadow="0 8px 20px rgba(124, 58, 237, 0.25)"
              >
                <Icon as={FiSliders} boxSize={{ base: 5, md: 6 }} />
              </Flex>
              <Box minW={0}>
                <Heading size={{ base: "md", md: "lg" }} fontWeight="800" color={headingColor} letterSpacing="tight">
                  Sidebar{" "}
                  <Box as="span" bgGradient="linear(to-r, purple.500, blue.500)" bgClip="text">
                    Customization
                  </Box>
                </Heading>
                <Text fontSize={{ base: "xs", md: "sm" }} color={mutedColor} mt={1} fontWeight="500">
                  Personalize highlight themes for your navigation modules.
                </Text>
              </Box>
            </HStack>

            <Badge
              colorScheme="purple"
              variant="subtle"
              borderRadius="full"
              px={3.5}
              py={1.5}
              fontSize="xs"
              fontWeight="700"
              whiteSpace="nowrap"
              flexShrink={0}
            >
              {visibleSidebarItems.length} modules
            </Badge>
          </Flex>
        </Box>

        <Box
          w="100%"
          p={{ base: 3, md: 5 }}
          bg={surfaceBg}
          borderRadius="2xl"
          borderWidth="1px"
          borderColor={borderColor}
          shadow="sm"
        >
          <Accordion allowMultiple defaultIndex={[0]}>
            {visibleSidebarItems.map((item) => (
              <AccordionItem key={item.id} border="none" mb={2.5}>
                <AccordionButton
                  borderRadius="xl"
                  px={4}
                  py={3}
                  bg={itemHoverBg}
                  _hover={{ bg: itemHoverBg }}
                >
                  <Flex flex="1" align="center" justify="space-between" textAlign="left" mr={2} gap={3}>
                    <HStack spacing={3}>
                      <Box color={iconBadgeColor} fontSize="15px">
                        {item.icon}
                      </Box>
                      <Text fontWeight="700" fontSize="sm" color={headingColor}>
                        {item.name}
                      </Text>
                      {themeConfig.sidebarColors?.[item.name] && (
                        <Box
                          w="12px"
                          h="12px"
                          borderRadius="full"
                          bg={
                            colorMode === "dark"
                              ? themeConfig.sidebarColors[item.name].dark || themeConfig.sidebarColors[item.name].light
                              : themeConfig.sidebarColors[item.name].light || themeConfig.sidebarColors[item.name].dark
                          }
                          borderWidth="1px"
                          borderColor={borderColor}
                        />
                      )}
                    </HStack>
                    <Badge
                      variant="subtle"
                      colorScheme={themeConfig.sidebarColors?.[item.name] ? "blue" : "gray"}
                      borderRadius="full"
                      fontSize="10px"
                      px={2.5}
                      py={0.5}
                    >
                      {themeConfig.sidebarColors?.[item.name] ? "Custom" : "Default"}
                    </Badge>
                  </Flex>
                  <AccordionIcon />
                </AccordionButton>
                <AccordionPanel px={0} pt={2} pb={1}>
                  {renderSidebarRow(item)}
                </AccordionPanel>
              </AccordionItem>
            ))}
          </Accordion>
        </Box>
      </VStack>
    </Box>
  );
});

export default ProfileSettings;
