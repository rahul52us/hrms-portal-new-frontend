"use client";

import { Box, Flex, IconButton, Text, useColorModeValue } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { usePathname } from "next/navigation";
import { BiLeftArrowAlt, BiRightArrowAlt } from "react-icons/bi";
import stores from "../../../../../store/stores";
import SearchBar from "../HeaderNavbar/SearchBar/SearchBar";

const SUPERADMIN_ROUTE_LABELS: Record<string, string> = {
  "/dashboard": "Platform Overview",
  "/dashboard/companies": "Companies Directory",
  "/dashboard/admins": "Companies Directory",
  "/dashboard/permissions": "Permissions Matrix",
  "/dashboard/notifications": "Notifications Studio",
  "/dashboard/profile": "Theme Settings",
  "/dashboard/user-profile": "Account Profile",
};

const HeaderLogo = observer(() => {
  const pathname = usePathname();
  const toggleBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const toggleColor = useColorModeValue("gray.700", "gray.100");
  const toggleBorder = useColorModeValue("gray.200", "whiteAlpha.200");
  const toggleHoverBg = useColorModeValue("blue.50", "whiteAlpha.200");
  const toggleHoverColor = useColorModeValue("blue.600", "blue.300");
  const contextBg = useColorModeValue("slate.100", "whiteAlpha.100");
  const contextColor = useColorModeValue("slate.700", "gray.200");
  const contextBorder = useColorModeValue("gray.200", "whiteAlpha.150");

  const {
    auth: { user },
    layout: { fullScreenMode, openDashSidebarFun, isCallapse },
  } = stores;
  const isSuperadmin = String(user?.role || "").trim().toLowerCase() === "superadmin";
  const routeLabel = pathname ? SUPERADMIN_ROUTE_LABELS[pathname] || "Super Admin" : "Super Admin";

  return (
    <Flex width="100%" minW={0} alignItems="center" gap={{ base: 2, md: 3 }}>
      <Flex display={{ base: "none", xl: "flex" }} alignItems="center" flexShrink={0}>
          {/* Sidebar collapse/expand toggle */}
          <IconButton
            aria-label="Toggle sidebar"
            icon={
              isCallapse ? (
                <BiRightArrowAlt fontSize={20} />
              ) : (
                <BiLeftArrowAlt fontSize={20} />
              )
            }
            onClick={() => openDashSidebarFun()}
            isRound
            bg={toggleBg}
            color={toggleColor}
            border="1px solid"
            borderColor={toggleBorder}
            fontSize="lg"
            w={{ xl: "38px", "2xl": "40px" }}
            h={{ xl: "38px", "2xl": "40px" }}
            minW={{ xl: "38px", "2xl": "40px" }}
            _hover={{ bg: toggleHoverBg, color: toggleHoverColor, transform: "scale(1.04)" }}
            _active={{ transform: "scale(0.97)" }}
            transition="all 0.2s ease"
            sx={{ marginRight: "0.75rem" }}
          />

          {/* Fullscreen toggle — kept hidden as per original */}
          <IconButton
            aria-label="open the drawer button"
            icon={
              fullScreenMode ? (
                <BiRightArrowAlt fontSize={20} />
              ) : (
                <BiLeftArrowAlt fontSize={20} />
              )
            }
            onClick={() => openDashSidebarFun()}
            isRound
            bg="gray.700"
            color="white"
            fontSize="xl"
            w="40px"
            h="40px"
            minW="40px"
            _hover={{ bg: "blue.500", transform: "scale(1.05)" }}
            _active={{ bg: "blue.600", transform: "scale(0.97)" }}
            transition="all 0.2s ease"
            sx={{ marginRight: "1rem", marginTop: "2px" }}
            display="none"
          />
        </Flex>
      {isSuperadmin && (
        <Box
          display={{ base: "none", lg: "flex" }}
          alignItems="center"
          gap={2}
          px={3.5}
          py={1.5}
          borderRadius="full"
          bg={contextBg}
          borderWidth="1px"
          borderColor={contextBorder}
          flexShrink={0}
        >
          <Box w="7px" h="7px" borderRadius="full" bg="blue.500" />
          <Text fontSize="xs" fontWeight="700" color={contextColor} whiteSpace="nowrap">
            {routeLabel}
          </Text>
        </Box>
      )}
      <SearchBar />
    </Flex>
  );
});

export default HeaderLogo;
