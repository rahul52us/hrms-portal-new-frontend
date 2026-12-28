"use client";

import {
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerOverlay,
  Flex,
  Icon,
  IconButton,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Portal,
  SimpleGrid,
  Text,
  VStack,
  useBreakpointValue,
  useColorMode,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import { PrivateAvatar as Avatar } from "@/app/component/common/PrivateImage";
import { observer } from "mobx-react-lite";
import {
  FaCheck,
  FaHome,
  FaKey,
  FaPalette,
  FaSignOutAlt,
  FaUser,
} from "react-icons/fa";
import { FiChevronRight, FiGrid, FiLock, FiMoon, FiSun, FiX } from "react-icons/fi";
import stores from "../../../../../../store/stores";
import { authentication } from "../../../../../../config/utils/routes";
import { formatRoleLabel, getDefaultAuthenticatedRoute } from "../../../../../../config/utils/roleAccess";
import { THEME_COLOR_SWATCHES } from "../../../../../../theme/theme";
import { useRouter } from "next/navigation";
import ProfileDetailsModal from "../../../../../../component/ProfileSettings/component/ProfileDetailsModal/ProfileDetailsModal";

const HeaderProfile = observer(() => {
  const {
    auth: { user, doLogout },
    themeStore: { themeConfig, setThemeConfig, setOpenThemeDrawer },
  } = stores;
  const router = useRouter();
  const isMobileSheet = Boolean(useBreakpointValue({ base: true, md: false }));
  const {
    isOpen: isMenuOpen,
    onOpen: onMenuOpen,
    onClose: onMenuClose,
  } = useDisclosure();
  const { isOpen: profileIsOpen, onClose: profileOnClose } = useDisclosure();
  const { colorMode, toggleColorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const homeRoute = getDefaultAuthenticatedRoute(user);
  const isSuperadmin = String(user?.role || "").trim().toLowerCase() === "superadmin";

  const activeThemeHex = String(
    themeConfig?.colors?.custom?.light?.primary || "#1E90FF"
  ).toUpperCase();

  const menuBg = useColorModeValue("white", "#131926");
  const menuBorder = useColorModeValue("gray.200", "whiteAlpha.150");
  const identityBg = useColorModeValue("gray.50", "rgba(255,255,255,0.04)");
  const headerSurface = useColorModeValue("gray.100", "rgba(255,255,255,0.06)");
  const headingColor = useColorModeValue("gray.900", "white");
  const mutedColor = useColorModeValue("gray.500", "gray.400");
  const tileBg = useColorModeValue("gray.50", "rgba(255,255,255,0.05)");
  const tileHoverBg = useColorModeValue("gray.100", "rgba(255,255,255,0.10)");
  const tileBorder = useColorModeValue("gray.200", "rgba(255,255,255,0.10)");
  const roleBadgeBg = useColorModeValue("brand.50", "rgba(99,102,241,0.18)");
  const roleBadgeColor = useColorModeValue("brand.700", "brand.200");
  const handleBg = useColorModeValue("gray.300", "whiteAlpha.300");
  const closeBtnBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const logoutBg = useColorModeValue("red.50", "rgba(239,68,68,0.14)");
  const logoutBorder = useColorModeValue("red.100", "rgba(248,113,113,0.28)");
  const logoutHoverBg = useColorModeValue("red.100", "rgba(239,68,68,0.22)");
  const logoutColor = useColorModeValue("red.600", "red.300");

  const displayName = user?.name || user?.username || "Account";
  const displayEmail = user?.username && user?.name && user.username !== user.name ? user.username : "";

  const navigateAndClose = (href: string) => {
    onMenuClose();
    router.push(href);
  };

  const handleOpenTheme = () => {
    onMenuClose();
    setOpenThemeDrawer();
  };

  const handleLogout = () => {
    onMenuClose();
    doLogout();
    router.push(authentication.login);
  };

  const renderPanelContent = (forSheet: boolean) => (
    <Box w="full">
      {/* User Identity Card */}
      <Flex
        align="center"
        gap={3.5}
        p={forSheet ? 3.5 : 3}
        borderRadius={forSheet ? "20px" : "16px"}
        bg={identityBg}
        borderWidth="1px"
        borderColor={tileBorder}
      >
        <Box
          p="2px"
          borderRadius="full"
          bg="brand.500"
          boxShadow="0 4px 12px rgba(15, 23, 42, 0.14)"
          flexShrink={0}
        >
          <Avatar
            src={user?.pic?.url || undefined}
            size="md"
            w={forSheet ? "46px" : "42px"}
            h={forSheet ? "46px" : "42px"}
            borderRadius="full"
            name={displayName}
            bg="brand.500"
            color="white"
            fontWeight="800"
            borderWidth="2px"
            borderColor={menuBg}
          />
        </Box>
        <Box minW={0} flex={1}>
          <Text
            fontWeight="800"
            fontSize={forSheet ? "16px" : "sm"}
            color={headingColor}
            lineHeight="1.2"
            noOfLines={1}
          >
            {displayName}
          </Text>
          {displayEmail && (
            <Text fontSize="xs" color={mutedColor} mt={0.5} noOfLines={1}>
              {displayEmail}
            </Text>
          )}
          <Box
            display="inline-flex"
            alignItems="center"
            mt={1.5}
            px={2.5}
            py="2px"
            borderRadius="full"
            bg={roleBadgeBg}
            color={roleBadgeColor}
            fontSize="10px"
            fontWeight="800"
            letterSpacing="0.06em"
            textTransform="uppercase"
          >
            {formatRoleLabel(user?.role)}
          </Box>
        </Box>
      </Flex>

      {/* Quick Navigation Tiles */}
      <SimpleGrid columns={3} spacing={2.5} mt={forSheet ? 4 : 3.5}>
        {[
          {
            label: "Home",
            icon: FaHome,
            iconBg: "rgba(59, 130, 246, 0.14)",
            iconColor: isDark ? "blue.300" : "blue.600",
            onClick: () => navigateAndClose(homeRoute),
          },
          {
            label: "Dashboard",
            icon: FiGrid,
            iconBg: "rgba(139, 92, 246, 0.14)",
            iconColor: isDark ? "purple.300" : "purple.600",
            onClick: () => navigateAndClose(isSuperadmin ? "/dashboard/companies" : homeRoute),
          },
          {
            label: "Password",
            icon: FiLock,
            iconBg: "rgba(245, 158, 11, 0.16)",
            iconColor: isDark ? "orange.300" : "orange.600",
            onClick: () => navigateAndClose("/dashboard/user-profile"),
          },
        ].map((tile) => (
          <Flex
            key={tile.label}
            as="button"
            type="button"
            direction="column"
            align="center"
            justify="center"
            gap={2}
            py={forSheet ? 3.5 : 2.5}
            px={2}
            borderRadius={forSheet ? "18px" : "14px"}
            bg={tileBg}
            borderWidth="1px"
            borderColor={tileBorder}
            transition="all 0.16s ease"
            _hover={{ bg: tileHoverBg }}
            _active={{ transform: "scale(0.95)" }}
            onClick={tile.onClick}
          >
            <Flex
              w={forSheet ? "34px" : "30px"}
              h={forSheet ? "34px" : "30px"}
              borderRadius="11px"
              bg={tile.iconBg}
              color={tile.iconColor}
              align="center"
              justify="center"
            >
              <Icon as={tile.icon} boxSize={forSheet ? 4 : 3.5} />
            </Flex>
            <Text fontSize={forSheet ? "12px" : "11px"} fontWeight="700" color={headingColor} noOfLines={1}>
              {tile.label}
            </Text>
          </Flex>
        ))}
      </SimpleGrid>

      <Divider my={forSheet ? 4 : 3.5} borderColor={menuBorder} />

      {/* Theme Mode Segmented Control */}
      <Box>
        <Text
          fontSize="10px"
          fontWeight="800"
          letterSpacing="0.08em"
          textTransform="uppercase"
          color={mutedColor}
          mb={2}
        >
          Appearance
        </Text>
        <SimpleGrid
          columns={2}
          spacing={1.5}
          p={1}
          borderRadius="14px"
          bg={headerSurface}
          borderWidth="1px"
          borderColor={tileBorder}
        >
          <Button
            h={forSheet ? "40px" : "34px"}
            borderRadius="11px"
            leftIcon={<FiSun size={15} />}
            variant="ghost"
            bg={!isDark ? menuBg : "transparent"}
            color={!isDark ? headingColor : mutedColor}
            boxShadow={!isDark ? "sm" : "none"}
            fontWeight={!isDark ? "700" : "600"}
            fontSize="13px"
            _hover={{ bg: !isDark ? menuBg : tileHoverBg }}
            onClick={() => {
              if (isDark) toggleColorMode();
            }}
          >
            Light
          </Button>
          <Button
            h={forSheet ? "40px" : "34px"}
            borderRadius="11px"
            leftIcon={<FiMoon size={15} />}
            variant="ghost"
            bg={isDark ? menuBg : "transparent"}
            color={isDark ? headingColor : mutedColor}
            boxShadow={isDark ? "sm" : "none"}
            fontWeight={isDark ? "700" : "600"}
            fontSize="13px"
            _hover={{ bg: isDark ? menuBg : tileHoverBg }}
            onClick={() => {
              if (!isDark) toggleColorMode();
            }}
          >
            Dark
          </Button>
        </SimpleGrid>
      </Box>

      {/* Theme Color Swatches */}
      <Box mt={forSheet ? 4 : 3.5}>
        <Flex justify="space-between" align="center" mb={2}>
          <Text
            fontSize="10px"
            fontWeight="800"
            letterSpacing="0.08em"
            textTransform="uppercase"
            color={mutedColor}
          >
            Accent Color
          </Text>
          <Box
            as="button"
            type="button"
            fontSize="12px"
            fontWeight="700"
            color="brand.500"
            _hover={{ textDecoration: "underline" }}
            onClick={handleOpenTheme}
          >
            More colors
          </Box>
        </Flex>

        <SimpleGrid columns={4} spacing={2.5}>
          {THEME_COLOR_SWATCHES.map((swatch) => {
            const selected = activeThemeHex === swatch.code;
            return (
              <Box
                key={swatch.code}
                as="button"
                type="button"
                aria-label={`Select ${swatch.name} theme`}
                h={forSheet ? "36px" : "30px"}
                borderRadius={forSheet ? "12px" : "9px"}
                bg={swatch.code}
                display="flex"
                alignItems="center"
                justifyContent="center"
                border={selected ? "2px solid white" : "1px solid transparent"}
                boxShadow={selected ? `0 0 0 2px ${swatch.code}` : "inset 0 0 0 1px rgba(0,0,0,0.06)"}
                _hover={{ transform: "scale(1.04)" }}
                _active={{ transform: "scale(0.94)" }}
                transition="all 0.15s ease"
                onClick={() => setThemeConfig("colors.custom.light.primary", swatch.code)}
              >
                {selected && <FaCheck color="white" size={forSheet ? 13 : 11} />}
              </Box>
            );
          })}
        </SimpleGrid>
      </Box>

      <Divider my={forSheet ? 4 : 3.5} borderColor={menuBorder} />

      {/* Action Rows */}
      <VStack spacing={2} align="stretch">
        <Flex
          as="button"
          type="button"
          w="full"
          align="center"
          justify="space-between"
          px={3.5}
          h={forSheet ? "48px" : "42px"}
          borderRadius={forSheet ? "16px" : "12px"}
          bg={tileBg}
          borderWidth="1px"
          borderColor={tileBorder}
          transition="all 0.15s ease"
          _hover={{ bg: tileHoverBg }}
          _active={{ transform: "scale(0.98)" }}
          onClick={handleOpenTheme}
        >
          <Flex align="center" gap={3}>
            <Flex
              w="30px"
              h="30px"
              borderRadius="10px"
              bg={roleBadgeBg}
              color="brand.500"
              align="center"
              justify="center"
            >
              <Icon as={FaPalette} boxSize={3.5} />
            </Flex>
            <Text fontWeight="700" fontSize={forSheet ? "14px" : "sm"} color={headingColor}>
              Customize Theme
            </Text>
          </Flex>
          <Icon as={FiChevronRight} boxSize={4} color={mutedColor} />
        </Flex>

        <Button
          w="full"
          h={forSheet ? "48px" : "42px"}
          borderRadius={forSheet ? "16px" : "12px"}
          bg={logoutBg}
          borderWidth="1px"
          borderColor={logoutBorder}
          color={logoutColor}
          fontWeight="700"
          fontSize={forSheet ? "14px" : "sm"}
          leftIcon={<FaSignOutAlt size={15} />}
          _hover={{ bg: logoutHoverBg }}
          _active={{ transform: "scale(0.98)" }}
          transition="all 0.15s ease"
          onClick={handleLogout}
        >
          Logout
        </Button>
      </VStack>
    </Box>
  );

  if (!user) {
    return (
      <Menu closeOnSelect={true} placement="bottom-end" gutter={12}>
        <MenuButton
          as={IconButton}
          aria-label="User Menu"
          icon={<Avatar size="sm" borderRadius="full" />}
          size="sm"
          variant="ghost"
        />
        <Portal>
          <MenuList minWidth="220px" boxShadow="md" borderRadius="md" zIndex={1300} p={2}>
            <VStack spacing={2}>
              <MenuItem onClick={() => router.push(authentication.login)}>
                <Icon as={FaUser} boxSize={5} mr={2} color="blue.500" />
                <Text>Login</Text>
              </MenuItem>
              <MenuItem onClick={() => router.push(authentication.createOrganisationStep1)}>
                <Icon as={FaKey} boxSize={5} mr={2} color="blue.500" />
                <Text>Create New Account</Text>
              </MenuItem>
            </VStack>
          </MenuList>
        </Portal>
      </Menu>
    );
  }

  return (
    <>
      {isMobileSheet ? (
        <>
          <Button
            aria-label="Open account menu"
            variant="ghost"
            h="auto"
            minW={0}
            p="2px"
            borderRadius="full"
            bg="transparent"
            _active={{ transform: "scale(0.93)" }}
            transition="transform 0.15s ease"
            onClick={onMenuOpen}
          >
            <Avatar
              src={user?.pic?.url || undefined}
              size="sm"
              w="38px"
              h="38px"
              borderRadius="full"
              name={displayName}
              bg="brand.500"
              color="white"
              fontWeight="800"
            />
          </Button>

          <Drawer isOpen={isMenuOpen} placement="bottom" onClose={onMenuClose}>
            <DrawerOverlay backdropFilter="blur(5px)" bg="blackAlpha.500" />
            <DrawerContent
              bg={menuBg}
              borderTopRadius="28px"
              borderTopWidth="1px"
              borderColor={menuBorder}
              boxShadow="0 -16px 48px rgba(15, 23, 42, 0.24)"
              maxH="88dvh"
              overflow="hidden"
            >
              {/* Drag Handle + Header */}
              <Box pt={2.5} pb={2} px={5} flexShrink={0}>
                <Box w="40px" h="4px" borderRadius="full" bg={handleBg} mx="auto" mb={3} />
                <Flex align="center" justify="space-between">
                  <Text fontSize="15px" fontWeight="800" color={headingColor} letterSpacing="-0.01em">
                    Account &amp; Preferences
                  </Text>
                  <IconButton
                    aria-label="Close account sheet"
                    icon={<FiX size={17} />}
                    onClick={onMenuClose}
                    w="34px"
                    h="34px"
                    minW="34px"
                    borderRadius="full"
                    bg={closeBtnBg}
                    color={headingColor}
                    _hover={{ bg: tileHoverBg }}
                    _active={{ transform: "scale(0.92)" }}
                  />
                </Flex>
              </Box>

              <DrawerBody
                px={5}
                pt={2}
                pb="max(env(safe-area-inset-bottom, 0px), 22px)"
                overflowY="auto"
                sx={{
                  WebkitOverflowScrolling: "touch",
                  scrollbarWidth: "none",
                  "&::-webkit-scrollbar": { display: "none" },
                }}
              >
                {renderPanelContent(true)}
              </DrawerBody>
            </DrawerContent>
          </Drawer>
        </>
      ) : (
        <Menu
          isOpen={isMenuOpen}
          onOpen={onMenuOpen}
          onClose={onMenuClose}
          closeOnSelect={false}
          placement="bottom-end"
          gutter={14}
        >
          <MenuButton
            as={Button}
            aria-label="User Menu"
            variant="ghost"
            h="auto"
            minW={0}
            p={0.5}
            borderRadius="full"
            bg="transparent"
            _hover={{ transform: "scale(1.04)", boxShadow: "0 0 0 2px var(--chakra-colors-brand-400)" }}
            _active={{ transform: "scale(0.98)" }}
            transition="all 0.2s ease"
          >
            <Avatar
              src={user?.pic?.url || undefined}
              size="sm"
              w="38px"
              h="38px"
              borderRadius="full"
              name={displayName}
              bg="brand.500"
              color="white"
              fontWeight="800"
            />
          </MenuButton>
          <Portal>
            <MenuList
              w="312px"
              maxW="calc(100vw - 24px)"
              borderRadius="22px"
              p={3.5}
              border="1px solid"
              borderColor={menuBorder}
              boxShadow={
                isDark
                  ? "0 20px 50px rgba(0,0,0,0.65)"
                  : "0 18px 44px -8px rgba(15,23,42,0.18)"
              }
              bg={menuBg}
              zIndex={1300}
            >
              {renderPanelContent(false)}
            </MenuList>
          </Portal>
        </Menu>
      )}

      <ProfileDetailsModal isOpen={profileIsOpen} onClose={profileOnClose} user={user} />
    </>
  );
});

export default HeaderProfile;
