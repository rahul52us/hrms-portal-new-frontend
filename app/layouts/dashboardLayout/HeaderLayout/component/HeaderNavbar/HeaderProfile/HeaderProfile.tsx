"use client";

import {
  Box,
  Button,
  Divider,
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
import { FiGrid, FiLock, FiMoon, FiSun } from "react-icons/fi";
import stores from "../../../../../../store/stores";
import { authentication } from "../../../../../../config/utils/routes";
import { formatRoleLabel, getDefaultAuthenticatedRoute } from "../../../../../../config/utils/roleAccess";
import { THEME_COLOR_SWATCHES } from "../../../../../../theme/theme";
import { useRouter } from "next/navigation";
import ProfileDetailsModal from "../../../../../../component/ProfileSettings/component/ProfileDetailsModal/ProfileDetailsModal";

const HeaderProfile = observer(() => {
  const { auth: { doLogout } } = stores;
  const router = useRouter();
  const {
    auth: { user },
    themeStore: { themeConfig, setThemeConfig, setOpenThemeDrawer },
  } = stores;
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

  const menuBg = useColorModeValue("white", "#161B26");
  const menuBorder = useColorModeValue("gray.200", "whiteAlpha.150");
  const headerSurface = useColorModeValue("gray.50", "whiteAlpha.50");
  const headingColor = useColorModeValue("gray.900", "white");
  const mutedColor = useColorModeValue("gray.500", "gray.400");
  const tileBg = useColorModeValue("gray.50", "whiteAlpha.100");
  const tileHoverBg = useColorModeValue("gray.100", "whiteAlpha.200");
  const tileBorder = useColorModeValue("gray.200", "whiteAlpha.150");
  const roleBadgeBg = useColorModeValue("brand.50", "whiteAlpha.150");
  const roleBadgeColor = useColorModeValue("brand.700", "gray.200");
  const hoverMenuBg = useColorModeValue("gray.100", "whiteAlpha.100");

  return user ? (
    <>
      <Menu isOpen={isMenuOpen} onOpen={onMenuOpen} onClose={onMenuClose} closeOnSelect={true} placement="bottom-end">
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
            name={user?.name || user?.username}
            bg="brand.500"
            color="white"
            fontWeight="bold"
          />
        </MenuButton>
        <Portal>
          <MenuList
            w={{ base: "calc(100vw - 24px)", sm: "296px" }}
            maxW="calc(100vw - 24px)"
            borderRadius="2xl"
            p={4}
            border="1px solid"
            borderColor={menuBorder}
            boxShadow={
              isDark
                ? "0 20px 50px rgba(0,0,0,0.65)"
                : "0 16px 40px -8px rgba(15,23,42,0.16)"
            }
            bg={menuBg}
            zIndex={1300}
          >
            {/* User Identity Header */}
            <Flex align="center" gap={3} pb={3.5} borderBottomWidth="1px" borderColor={menuBorder}>
              <Avatar
                src={user?.pic?.url || undefined}
                size="md"
                w="42px"
                h="42px"
                borderRadius="full"
                name={user?.name || user?.username}
                bg="brand.500"
                color="white"
                fontWeight="bold"
                flexShrink={0}
              />
              <Box minW={0} flex={1}>
                <Text fontWeight="700" fontSize="sm" color={headingColor} noOfLines={1}>
                  {user?.name || user?.username}
                </Text>
                <Box
                  display="inline-block"
                  mt={1}
                  px={2}
                  py={0.5}
                  borderRadius="md"
                  bg={roleBadgeBg}
                  color={roleBadgeColor}
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                >
                  {formatRoleLabel(user?.role)}
                </Box>
              </Box>
            </Flex>

            {/* 3 Quick Navigation Tiles */}
            <SimpleGrid columns={3} spacing={2} mt={3.5}>
              <MenuItem
                as="button"
                type="button"
                display="flex"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                gap={1.5}
                py={2.5}
                px={2}
                borderRadius="xl"
                bg={tileBg}
                borderWidth="1px"
                borderColor={tileBorder}
                _hover={{ bg: tileHoverBg }}
                _focus={{ bg: tileHoverBg }}
                onClick={() => router.push(homeRoute)}
              >
                <Flex
                  w="28px"
                  h="28px"
                  borderRadius="lg"
                  bg="rgba(59, 130, 246, 0.16)"
                  color="blue.400"
                  align="center"
                  justify="center"
                >
                  <Icon as={FaHome} boxSize={3.5} />
                </Flex>
                <Text fontSize="11px" fontWeight="600" color={headingColor}>
                  Home
                </Text>
              </MenuItem>

              <MenuItem
                as="button"
                type="button"
                display="flex"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                gap={1.5}
                py={2.5}
                px={2}
                borderRadius="xl"
                bg={tileBg}
                borderWidth="1px"
                borderColor={tileBorder}
                _hover={{ bg: tileHoverBg }}
                _focus={{ bg: tileHoverBg }}
                onClick={() => router.push(isSuperadmin ? "/dashboard/companies" : homeRoute)}
              >
                <Flex
                  w="28px"
                  h="28px"
                  borderRadius="lg"
                  bg="rgba(139, 92, 246, 0.16)"
                  color="purple.400"
                  align="center"
                  justify="center"
                >
                  <Icon as={FiGrid} boxSize={3.5} />
                </Flex>
                <Text fontSize="11px" fontWeight="600" color={headingColor}>
                  Dashboard
                </Text>
              </MenuItem>

              <MenuItem
                as="button"
                type="button"
                display="flex"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                gap={1.5}
                py={2.5}
                px={2}
                borderRadius="xl"
                bg={tileBg}
                borderWidth="1px"
                borderColor={tileBorder}
                _hover={{ bg: tileHoverBg }}
                _focus={{ bg: tileHoverBg }}
                onClick={() => router.push("/dashboard/user-profile")}
              >
                <Flex
                  w="28px"
                  h="28px"
                  borderRadius="lg"
                  bg="rgba(245, 158, 11, 0.16)"
                  color="orange.400"
                  align="center"
                  justify="center"
                >
                  <Icon as={FiLock} boxSize={3.5} />
                </Flex>
                <Text fontSize="11px" fontWeight="600" color={headingColor}>
                  Password
                </Text>
              </MenuItem>
            </SimpleGrid>

            <Divider my={3.5} borderColor={menuBorder} />

            {/* THEME MODE Section */}
            <Box>
              <Text
                fontSize="10px"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
                color={mutedColor}
                mb={2}
              >
                Theme Mode
              </Text>
              <SimpleGrid columns={2} spacing={1.5} p={1} borderRadius="xl" bg={headerSurface} borderWidth="1px" borderColor={tileBorder}>
                <Button
                  size="sm"
                  h="34px"
                  borderRadius="lg"
                  leftIcon={<FiSun />}
                  variant="ghost"
                  bg={!isDark ? menuBg : "transparent"}
                  color={!isDark ? headingColor : mutedColor}
                  boxShadow={!isDark ? "sm" : "none"}
                  fontWeight={!isDark ? "700" : "500"}
                  _hover={{ bg: !isDark ? menuBg : tileHoverBg }}
                  onClick={() => { if (isDark) toggleColorMode(); }}
                >
                  Light
                </Button>
                <Button
                  size="sm"
                  h="34px"
                  borderRadius="lg"
                  leftIcon={<FiMoon />}
                  variant="ghost"
                  bg={isDark ? tileHoverBg : "transparent"}
                  color={isDark ? headingColor : mutedColor}
                  boxShadow={isDark ? "sm" : "none"}
                  fontWeight={isDark ? "700" : "500"}
                  _hover={{ bg: isDark ? tileHoverBg : tileBg }}
                  onClick={() => { if (!isDark) toggleColorMode(); }}
                >
                  Dark
                </Button>
              </SimpleGrid>
            </Box>

            {/* THEME COLOR 2x4 Swatch Grid */}
            <Box mt={3.5}>
              <Flex justify="space-between" align="center" mb={2}>
                <Text
                  fontSize="10px"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  color={mutedColor}
                >
                  Theme Color
                </Text>
                <Box
                  as="button"
                  type="button"
                  fontSize="xs"
                  fontWeight="600"
                  color="brand.400"
                  _hover={{ textDecoration: "underline" }}
                  onClick={() => {
                    onMenuClose();
                    setOpenThemeDrawer();
                  }}
                >
                  More
                </Box>
              </Flex>

              <SimpleGrid columns={4} spacing={2}>
                {THEME_COLOR_SWATCHES.map((swatch) => {
                  const selected = activeThemeHex === swatch.code;
                  return (
                    <Box
                      key={swatch.code}
                      as="button"
                      type="button"
                      aria-label={`Select ${swatch.name} theme`}
                      h="28px"
                      borderRadius="lg"
                      bg={swatch.code}
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      border={selected ? "2px solid white" : "1px solid transparent"}
                      boxShadow={selected ? `0 0 0 1px ${swatch.code}` : "none"}
                      _hover={{ transform: "scale(1.05)" }}
                      transition="all 0.15s ease"
                      onClick={() => setThemeConfig("colors.custom.light.primary", swatch.code)}
                    >
                      {selected && <FaCheck color="white" size={11} />}
                    </Box>
                  );
                })}
              </SimpleGrid>
            </Box>

            <Divider my={3.5} borderColor={menuBorder} />

            {/* Customize Theme */}
            <MenuItem
              bg="transparent"
              borderRadius="xl"
              px={2.5}
              py={2}
              mb={1}
              _hover={{ bg: hoverMenuBg }}
              _focus={{ bg: hoverMenuBg }}
              onClick={() => {
                onMenuClose();
                setOpenThemeDrawer();
              }}
            >
              <Flex align="center" gap={2.5}>
                <Icon as={FaPalette} boxSize={4} color="brand.400" />
                <Text fontWeight="600" fontSize="sm" color={headingColor}>
                  Customize Theme
                </Text>
              </Flex>
            </MenuItem>

            {/* Logout */}
            <MenuItem
              bg="transparent"
              borderRadius="xl"
              px={2.5}
              py={2}
              _hover={{ bg: isDark ? "rgba(239, 68, 68, 0.14)" : "red.50" }}
              _focus={{ bg: isDark ? "rgba(239, 68, 68, 0.14)" : "red.50" }}
              onClick={() => {
                doLogout();
                router.push(authentication.login);
              }}
            >
              <Flex align="center" gap={2.5}>
                <Icon as={FaSignOutAlt} boxSize={4} color="red.400" />
                <Text fontWeight="600" fontSize="sm" color="red.400">
                  Logout
                </Text>
              </Flex>
            </MenuItem>
          </MenuList>
        </Portal>
      </Menu>
      <ProfileDetailsModal isOpen={profileIsOpen} onClose={profileOnClose} user={user} />
    </>
  ) : (
    <Menu closeOnSelect={true} placement="bottom-end">
      <MenuButton
        as={IconButton}
        aria-label="User Menu"
        icon={<Avatar size="sm" borderRadius="full" />}
        size="sm"
        variant="ghost"
      />
      <Portal>
        <MenuList minWidth="220px" boxShadow="md" borderRadius="md" zIndex={9999} p={2}>
          <VStack spacing={2}>
            <MenuItem onClick={() => router.push(authentication.login)}>
              <Icon as={FaUser} boxSize={6} mr={2} color="blue.500" />
              <Text>Login</Text>
            </MenuItem>
            <MenuItem onClick={() => router.push(authentication.createOrganisationStep1)}>
              <Icon as={FaKey} boxSize={6} mr={2} color="blue.500" />
              <Text>Create New Account</Text>
            </MenuItem>
          </VStack>
        </MenuList>
      </Portal>
    </Menu>
  );
});

export default HeaderProfile;
