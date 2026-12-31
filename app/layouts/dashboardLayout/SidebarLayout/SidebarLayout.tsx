"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Accordion,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  Icon,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
  Portal,
  Text,
  VStack,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerOverlay,
  IconButton,
  useBreakpointValue,
  useColorMode,
  Tooltip,
  useTheme,
} from "@chakra-ui/react";
import { ChevronDownIcon, ChevronRightIcon } from "@chakra-ui/icons";
import { getSidebarDataByRole, getSidebarFooterDataByRole } from "./utils/SidebarItems";
import { observer } from "mobx-react-lite";
import { useRouter, usePathname } from "next/navigation";
import SidebarLogo from "./component/SidebarLogo";
import stores from "../../../store/stores";
import {
  createTintedDarkGradient,
  getReadableSidebarAccent,
  hexToRgba,
  normalizeDashboardPathForModule,
} from "../../../theme/theme";
import { FaCircle } from "react-icons/fa";
import { FiChevronRight, FiLogOut, FiUser, FiX } from "react-icons/fi";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import HeaderCompanySelector from "../HeaderLayout/component/CompanySelector/HeaderCompanySelector";
import { authentication } from "../../../config/utils/routes";
import { formatRoleLabel } from "../../../config/utils/roleAccess";
import {
  mediumSidebarWidth,
  sidebarWidth,
} from "../../../component/config/utils/variable";

export interface SidebarItem {
  id: number;
  name: string;
  icon: React.ReactElement;
  url: string;
  children?: SidebarItem[];
}

interface SidebarProps {
  isCollapsed: boolean;
  onItemClick: any;
  onLeafItemClick: any;
  openMobileSideDrawer: boolean;
  setOpenMobileSideDrawer: React.Dispatch<React.SetStateAction<boolean>>;
}

const ACTIVE_BG = "var(--sidebar-active-bg, rgba(255,255,255,0.1))";
const HOVER_BG = "var(--sidebar-hover-bg, rgba(255,255,255,0.06))";
const ACTIVE_TEXT = "var(--sidebar-active-text, rgba(255,255,255,0.95))"; 
const INACTIVE_TEXT = "var(--sidebar-inactive-text, rgba(255,255,255,0.65))"; 
const BORDER_COLOR = "var(--sidebar-border, rgba(255,255,255,0.07))";
const ICON_INACTIVE = "var(--sidebar-inactive-text, rgba(255,255,255,0.4))";

const renderIcon = (
  depth: number,
  icon: any,
  isActive: boolean,
  accentHex?: string | null,
  customIconFilter?: string,
) => {
  const active_color = accentHex || "var(--sidebar-active-text, rgba(255,255,255,0.95))";
  const inactive_color = accentHex || "var(--sidebar-inactive-text, rgba(255,255,255,0.55))";

  // Small dot icons (sub items)
  if (depth === 1) {
    return (
      <Icon
        as={FaCircle}
        boxSize={1.5}
        color={isActive ? active_color : inactive_color}
        opacity={isActive ? 1 : 0.7}
      />
    );
  }

  if (depth > 1) {
    return (
      <Icon
        as={FaCircle}
        boxSize={1}
        color={isActive ? active_color : inactive_color}
        opacity={isActive ? 1 : 0.6}
      />
    );
  }

  // MAIN ICON (top-level items)
  return (
    <Icon
      as={icon.type}
      boxSize={4}
      color={isActive ? active_color : inactive_color}
      opacity={isActive ? 1 : accentHex ? 0.85 : 1}
      transition="all 0.2s ease"
      transform={isActive ? "scale(1.1)" : "scale(1)"}
      filter={
        isActive
          ? customIconFilter || "drop-shadow(0 0 6px rgba(255,255,255,0.6))"
          : "none"
      }
    />
  );
};

const findPathToActiveItem = (
  items: SidebarItem[],
  activeItemId: number,
): number[] => {
  const path: number[] = [];
  const findPath = (
    items: SidebarItem[],
    id: number,
    currentPath: number[],
  ): boolean => {
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      if (item.id === id) {
        path.push(...currentPath, index);
        return true;
      }
      if (item.children && findPath(item.children, id, [...currentPath, index]))
        return true;
    }
    return false;
  };
  findPath(items, activeItemId, []);
  return path;
};

const checkIsActive = (
  item: SidebarItem,
  activeItemId: number | null,
): boolean => {
  if (item.id === activeItemId) return true;
  if (item.children)
    return item.children.some((child) => checkIsActive(child, activeItemId));
  return false;
};

const findItemIdByUrl = (
  items: SidebarItem[],
  url: string,
): number | null => {
  for (let item of items) {
    if (item.url === url) return item.id;
    if (item.children) {
      const found = findItemIdByUrl(item.children, url);
      if (found !== null) return found;
    }
  }
  return null;
};

const SidebarPopover = observer(
  ({
    item,
    depth,
    onClick,
    onLeafClick,
    isCollapsed,
    activeItemId,
  }: {
    item: SidebarItem;
    depth: number;
    onClick: any;
    onLeafClick: any;
    isCollapsed: boolean;
    activeItemId: number | null;
  }) => {
    const {
      themeStore: { themeConfig },
    } = stores;
    const [isPopoverOpen, setIsPopoverOpen] = useState(false);
    const theme = useTheme();
    const primaryColor = ((theme.colors?.brand || {}) as Record<number, string>)[500]
      || themeConfig.colors.custom.light.primary;
    const accentColor = getReadableSidebarAccent(primaryColor);
    const itemIsActive = checkIsActive(item, activeItemId);
    const isLeaf = !item.children || item.children.length === 0;
    const activeShadow = `0 4px 14px ${hexToRgba(accentColor, 0.25)}`;
    const iconFilter = itemIsActive ? `drop-shadow(0 0 6px rgba(255,255,255,0.55))` : "none";

    const handleMouseEnter = () => {
      if (item.children && item.children.length > 0 && isCollapsed)
        setIsPopoverOpen(true);
    };

    const handleItemClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsPopoverOpen(false);
      if (!item.children) onLeafClick(item);
      else onClick(item);
    };

    const ItemContent = (
      <Flex
        data-sidebar-item={item.url}
        aria-label={item.name}
        role={!item.children ? "button" : undefined}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleItemClick(e as any);
          }
        }}
        align="center"
        width="100%"
        onMouseEnter={handleMouseEnter}
        onClick={handleItemClick}
        position="relative"
      >
        <Flex
          align="center"
          justify={depth === 0 && isCollapsed ? "center" : "flex-start"}
          width="calc(100% - 8px)"
          cursor="pointer"
          py={depth === 0 ? 2 : 1.5}
          minH={{ base: "44px", xl: "38px" }}
          px={depth === 0 && isCollapsed ? 0 : 3}
          mx={1}
          bg={itemIsActive ? "rgba(255,255,255,0.18)" : "transparent"}
          boxShadow={itemIsActive ? activeShadow : "none"}
          color={itemIsActive ? ACTIVE_TEXT : INACTIVE_TEXT}
          fontWeight={itemIsActive ? "600" : "400"}
          fontSize="sm"
          transition="background 0.15s ease, color 0.15s ease, transform 0.15s ease"
          borderRadius="10px"
          position="relative"
          _before={
            itemIsActive && !(depth === 0 && isCollapsed)
              ? {
                  content: '""',
                  position: "absolute",
                  left: "0",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: "3px",
                  height: "56%",
                  borderRadius: "full",
                  bg: accentColor,
                }
              : undefined
          }
          _hover={{
            bg: itemIsActive ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.10)",
            color: ACTIVE_TEXT,
            transform: depth === 0 && isCollapsed ? "scale(1.04)" : "translateX(2px)",
          }}
        >
          <Box
            as="span"
            display="flex"
            alignItems="center"
            mr={depth === 0 && isCollapsed ? 0 : 2}
          >
            {renderIcon(
              depth,
              item.icon,
              itemIsActive,
              null,
              iconFilter,
            )}
          </Box>
          {!(depth === 0 && isCollapsed) && (
            <Flex flex={1} align="center" justify="space-between" gap={2}>
              <Text
                fontSize="sm"
                fontWeight={itemIsActive ? "600" : "400"}
                color={itemIsActive ? ACTIVE_TEXT : INACTIVE_TEXT}
                textShadow={
                  itemIsActive ? "var(--sidebar-text-shadow, 0 0 8px rgba(255,255,255,0.4))" : "none"
                }
              >
                {item.name}
              </Text>
              {item.children && <ChevronRightIcon color={ICON_INACTIVE} />}
            </Flex>
          )}
        </Flex>
      </Flex>
    );

    if (depth > 0 && isLeaf) return ItemContent;

    return (
      <Popover
        isOpen={isPopoverOpen}
        onClose={() => setIsPopoverOpen(false)}
        placement="right-start"
        closeOnBlur={false}
        trigger="hover"
        gutter={0}
      >
        <PopoverTrigger>
          <Box w="100%" display="inline-block">
            <Tooltip
              label={item.name}
              isDisabled={
                !isCollapsed ||
                (!!item.children && item.children.length > 0) ||
                depth > 0
              }
              placement="right"
              hasArrow
              bg="gray.700"
              color="white"
              px={3}
              py={2}
              borderRadius="md"
              fontSize="sm"
              zIndex={100}
            >
              {ItemContent}
            </Tooltip>
          </Box>
        </PopoverTrigger>
        {item.children && (
          <Portal>
            <PopoverContent
              zIndex={1200}
              w="200px"
              onMouseEnter={handleMouseEnter}
              bg="#1A1D27"
              border="1px solid"
              borderColor="rgba(255,255,255,0.08)"
              boxShadow="0 8px 32px rgba(0,0,0,0.4)"
              borderRadius="10px"
              overflow="hidden"
            >
              <PopoverHeader
                bg="#13151E"
                borderBottom="1px solid"
                borderColor="rgba(255,255,255,0.08)"
                px={4}
                py={3}
              >
                <Flex align="center" justify="space-between">
                  <Text fontSize="sm" fontWeight="600" color="white">
                    {item.name}
                  </Text>
                  <ChevronDownIcon color={ICON_INACTIVE} />
                </Flex>
              </PopoverHeader>
              <PopoverBody p={2}>
                <VStack align="start" spacing={0.5}>
                  {item.children.map((child) => (
                    <SidebarPopover
                      key={child.id}
                      item={child}
                      depth={depth + 1}
                      onClick={onClick}
                      onLeafClick={onLeafClick}
                      isCollapsed={isCollapsed}
                      activeItemId={activeItemId}
                    />
                  ))}
                </VStack>
              </PopoverBody>
            </PopoverContent>
          </Portal>
        )}
      </Popover>
    );
  },
);

const SidebarAccordion = observer(
  ({
    items,
    depth = 0,
    onClick,
    onLeafClick,
    activeItemId,
    expandedPath,
  }: {
    items: SidebarItem[];
    depth?: number;
    onClick: any;
    onLeafClick: any;
    activeItemId: number | null;
    expandedPath: number[];
  }) => {
    const {
      themeStore: { themeConfig },
    } = stores;
    const theme = useTheme();
    const primaryColor = ((theme.colors?.brand || {}) as Record<number, string>)[500]
      || themeConfig.colors.custom.light.primary;
    const accentColor = getReadableSidebarAccent(primaryColor);
    const expandedIndex =
      expandedPath.length > depth ? expandedPath[depth] : null;

    return (
      <Accordion
        width="100%"
        px={2}
        allowMultiple
        defaultIndex={expandedIndex !== null ? [expandedIndex] : []}
      >
        {items.map((item) => {
          const itemIsActive = checkIsActive(item, activeItemId);

          return (
            <AccordionItem key={item.id} border="none" width="100%">
              {() => (
                <>
                  <AccordionButton
                    data-sidebar-item={item.url}
                    my={0.5}
                    px={3}
                    py={2}
                    minH={{ base: "44px", xl: "38px" }}
                    borderRadius="10px"
                    bg={itemIsActive ? "rgba(255,255,255,0.18)" : "transparent"}
                    boxShadow={itemIsActive ? `0 4px 14px ${hexToRgba(accentColor, 0.25)}` : "none"}
                    color={itemIsActive ? ACTIVE_TEXT : INACTIVE_TEXT}
                    fontWeight={itemIsActive ? "600" : "400"}
                    fontSize="sm"
                    position="relative"
                    transition="background 0.15s ease, color 0.15s ease"
                    _focus={{ boxShadow: "none" }}
                    _before={
                      itemIsActive
                        ? {
                            content: '""',
                            position: "absolute",
                            left: "0",
                            top: "50%",
                            transform: "translateY(-50%)",
                            width: "3px",
                            height: "56%",
                            borderRadius: "full",
                            bg: accentColor,
                          }
                        : undefined
                    }
                    _hover={{
                      bg: itemIsActive ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.10)",
                      color: ACTIVE_TEXT,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!item.children) onLeafClick(item);
                      else onClick(item);
                    }}
                  >
                    <Flex
                      align="center"
                      justify="space-between"
                      width="100%"
                      cursor="pointer"
                      gap={2}
                    >
                      <Flex align="center" gap={3} minW={0}>
                        <Box as="span" display="flex" alignItems="center">
                          {renderIcon(
                            depth,
                            item.icon,
                            itemIsActive,
                            null,
                            itemIsActive ? "drop-shadow(0 0 6px rgba(255,255,255,0.55))" : "none",
                          )}
                        </Box>
                        <Text
                          fontSize="sm"
                          fontWeight={itemIsActive ? "600" : "400"}
                          color={itemIsActive ? ACTIVE_TEXT : INACTIVE_TEXT}
                          noOfLines={1}
                        >
                          {item.name}
                        </Text>
                      </Flex>
                      {item.children && (
                        <AccordionIcon color={ICON_INACTIVE} fontSize="14px" />
                      )}
                    </Flex>
                  </AccordionButton>
                  {item.children && (
                    <AccordionPanel pl={0} pr={0} pb={0} mt="-2px">
                      <VStack align="start" spacing={0}>
                        <SidebarAccordion
                          items={item.children}
                          depth={depth + 1}
                          onClick={onClick}
                          onLeafClick={onLeafClick}
                          activeItemId={activeItemId}
                          expandedPath={expandedPath}
                        />
                      </VStack>
                    </AccordionPanel>
                  )}
                </>
              )}
            </AccordionItem>
          );
        })}
      </Accordion>
    );
  },
);

const SidebarLayout: React.FC<SidebarProps> = observer(
  ({
    isCollapsed,
    onItemClick,
    onLeafItemClick,
    openMobileSideDrawer,
    setOpenMobileSideDrawer,
  }) => {
    const {
      auth: { user, doLogout },
      themeStore: { themeConfig },
    } = stores;
    const isSuperadmin = String(user?.role || "").trim().toLowerCase() === "superadmin";
    const router = useRouter();
    const pathname = usePathname();
    const { colorMode } = useColorMode();
    const isDark = colorMode === "dark";
    const isMobile = useBreakpointValue({ base: true, xl: false }) ?? false;
    const theme = useTheme();
    const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
    const accentScale = (theme.colors?.purple || {}) as Record<number, string>;
    const userThemeColor = user?.companyOrg?.primaryThemeColor || user?.companyDetails?.primaryThemeColor;

    const [sidebarData, setSidebarData] = useState<SidebarItem[]>([]);
    const [footerItems, setFooterItems] = useState<SidebarItem[]>([]);
    const [activeItemId, setActiveItemId] = useState<number | null>(1);

    useEffect(() => {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("activeSidebarItemId");
        if (stored) setActiveItemId(parseInt(stored, 10));
      }
    }, []);

    useEffect(() => {
      if (user?.role) {
        const roles = Array.from(
          new Set(
            [user.role]
              .filter(Boolean)
              .flatMap((item: string) => [item, String(item).toLowerCase()])
          )
        );
        setSidebarData(getSidebarDataByRole(roles, user));
        setFooterItems(getSidebarFooterDataByRole(roles, user));
      }
    }, [user]);

    const effectiveActiveItemId = useMemo(() => {
      const allItems = [...sidebarData, ...footerItems];
      if (!pathname || !allItems.length) return activeItemId;

      const normalizedPath = normalizeDashboardPathForModule(pathname, isSuperadmin);
      const matchedId =
        findItemIdByUrl(allItems, normalizedPath) ??
        findItemIdByUrl(allItems, pathname);
      return matchedId ?? activeItemId;
    }, [activeItemId, footerItems, isSuperadmin, pathname, sidebarData]);

    useEffect(() => {
      if (effectiveActiveItemId !== null && effectiveActiveItemId !== activeItemId) {
        setActiveItemId(effectiveActiveItemId);
      }
    }, [activeItemId, effectiveActiveItemId]);

    useEffect(() => {
      if (effectiveActiveItemId !== null && typeof window !== "undefined") {
        localStorage.setItem("activeSidebarItemId", effectiveActiveItemId.toString());
      }
    }, [effectiveActiveItemId]);

    const activeThemeHex =
      brandScale[500] ||
      themeConfig.colors?.custom?.light?.primary ||
      userThemeColor ||
      "#1E90FF";

    const sidebarGradient = createTintedDarkGradient(activeThemeHex, isDark);

    const sidebarGradientDark = createTintedDarkGradient(activeThemeHex, isDark);

    const textMode = (() => {
      if (!userThemeColor) return "light";
      const hex = userThemeColor.replace("#", "");
      if (hex.length !== 6 && hex.length !== 3) return "light";
      const r = parseInt(hex.substring(0, 2), 16) || 0;
      const g = parseInt(hex.substring(2, 4), 16) || 0;
      const b = parseInt(hex.substring(4, 6), 16) || 0;
      return ((r * 299 + g * 587 + b * 114) / 1000) >= 160 ? "dark" : "light";
    })();

    const cssVars = {
      "--sidebar-active-text": textMode === "dark" ? "rgba(0,0,0,0.9)" : "rgba(255,255,255,0.95)",
      "--sidebar-inactive-text": textMode === "dark" ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.65)",
      "--sidebar-hover-bg": textMode === "dark" ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)",
      "--sidebar-active-bg": textMode === "dark" ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.1)",
      "--sidebar-border": textMode === "dark" ? "rgba(0,0,0,0.1)" : "rgba(255,255,255,0.07)",
      "--sidebar-text-shadow": textMode === "dark" ? "none" : "0 0 8px rgba(255,255,255,0.4)",
    } as React.CSSProperties;

    const handleLeafItemClick = (item: SidebarItem) => {
      setActiveItemId(item.id);
      onLeafItemClick(item);
      if (isMobile) {
        setOpenMobileSideDrawer(false);
      }
      router.push(item.url);
    };

    useEffect(() => {
      if (!isMobile) setOpenMobileSideDrawer(false);
    }, [isMobile, setOpenMobileSideDrawer]);

    const expandedPath =
      effectiveActiveItemId !== null
        ? findPathToActiveItem(sidebarData, effectiveActiveItemId)
        : [];

    return (
      <>
        <Drawer
          isOpen={openMobileSideDrawer}
          placement="left"
          size="full"
          autoFocus={false}
          onClose={() => setOpenMobileSideDrawer(false)}
        >
          <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
          <DrawerContent
            bg={userThemeColor || "transparent"}
            bgImage={sidebarGradient}
            w="100%"
            maxW="100%"
            h="100dvh"
            minH="100vh"
            maxH="100dvh"
            borderRadius="0"
            boxShadow="none"
            overflow="hidden"
            display="flex"
            flexDirection="column"
            style={cssVars}
          >
            {/* Native-style Full-Width Drawer Header */}
            <Flex
              align="center"
              justify="space-between"
              gap={3}
              px={{ base: 4, sm: 5 }}
              pt="max(env(safe-area-inset-top, 0px), 16px)"
              pb={3.5}
              bg="rgba(0, 0, 0, 0.18)"
              borderBottom="1px solid"
              borderColor="rgba(255, 255, 255, 0.12)"
              flexShrink={0}
            >
              <SidebarLogo showBrand inDrawer />
              <IconButton
                aria-label="Close navigation menu"
                icon={<FiX size={20} />}
                onClick={() => setOpenMobileSideDrawer(false)}
                w="40px"
                h="40px"
                minW="40px"
                borderRadius="full"
                bg="rgba(255, 255, 255, 0.14)"
                border="1px solid"
                borderColor="rgba(255, 255, 255, 0.2)"
                color="white"
                flexShrink={0}
                _hover={{ bg: "rgba(255, 255, 255, 0.24)" }}
                _active={{ transform: "scale(0.92)" }}
                transition="all 0.15s ease"
              />
            </Flex>

            <DrawerBody
              px={{ base: 3.5, sm: 5 }}
              pt={4}
              pb={5}
              flex="1 1 auto"
              minH={0}
              overflowX="hidden"
              overflowY="auto"
              sx={{
                WebkitOverflowScrolling: "touch",
                scrollbarWidth: "none",
                "&::-webkit-scrollbar": { display: "none" },
              }}
            >
              {isSuperadmin && (
                <Box mb={5} px={1}>
                  <Text
                    fontSize="10px"
                    fontWeight="800"
                    color="rgba(255,255,255,0.6)"
                    textTransform="uppercase"
                    letterSpacing="0.09em"
                    mb={2}
                  >
                    Active Company Scope
                  </Text>
                  <HeaderCompanySelector compact />
                </Box>
              )}
              {isSuperadmin ? (
                <Box>
                  <Text
                    fontSize="10px"
                    fontWeight="800"
                    color="rgba(255,255,255,0.55)"
                    textTransform="uppercase"
                    letterSpacing="0.09em"
                    px={3}
                    mb={1.5}
                  >
                    Navigation
                  </Text>
                  <SidebarAccordion
                    items={sidebarData}
                    onClick={onItemClick}
                    onLeafClick={handleLeafItemClick}
                    activeItemId={effectiveActiveItemId}
                    expandedPath={expandedPath}
                  />
                </Box>
              ) : (
                <VStack align="stretch" spacing={4}>
                  {[
                    {
                      label: "Overview",
                      match: ["/employee", "/dashboard/hr", "/dashboard/timesheets", "/dashboard/user-profile", "/dashboard/calendar"],
                    },
                    {
                      label: "People & Organization",
                      match: ["/dashboard/users", "/dashboard/organization", "/dashboard/onboarding", "/dashboard/departments", "/dashboard/locations", "/dashboard/shifts", "/dashboard/assets", "/dashboard/projects"],
                    },
                    {
                      label: "Time, Leave & Pay",
                      match: ["/dashboard/workforce-policies", "/dashboard/requests", "/dashboard/my-attendance", "/dashboard/my-payslips", "/dashboard/attendance", "/dashboard/leave-management", "/dashboard/payroll"],
                    },
                    {
                      label: "Administration",
                      match: ["/dashboard/master-settings", "/dashboard/permissions"],
                    },
                  ].map((group) => {
                    const groupItems = sidebarData.filter((item) =>
                      group.match.includes(item.url)
                    );
                    if (!groupItems.length) return null;
                    return (
                      <Box key={group.label}>
                        <Text
                          fontSize="10px"
                          fontWeight="800"
                          color="rgba(255,255,255,0.52)"
                          textTransform="uppercase"
                          letterSpacing="0.09em"
                          px={3}
                          mb={1}
                        >
                          {group.label}
                        </Text>
                        <SidebarAccordion
                          items={groupItems}
                          onClick={onItemClick}
                          onLeafClick={handleLeafItemClick}
                          activeItemId={effectiveActiveItemId}
                          expandedPath={expandedPath}
                        />
                      </Box>
                    );
                  })}
                  {(() => {
                    const knownUrls = new Set([
                      "/employee", "/dashboard/hr", "/dashboard/timesheets", "/dashboard/user-profile", "/dashboard/calendar",
                      "/dashboard/users", "/dashboard/organization", "/dashboard/onboarding", "/dashboard/departments",
                      "/dashboard/locations", "/dashboard/shifts", "/dashboard/assets", "/dashboard/projects",
                      "/dashboard/workforce-policies", "/dashboard/requests", "/dashboard/my-attendance",
                      "/dashboard/my-payslips", "/dashboard/attendance", "/dashboard/leave-management",
                      "/dashboard/payroll", "/dashboard/master-settings", "/dashboard/permissions",
                    ]);
                    const extraItems = sidebarData.filter((item) => !knownUrls.has(item.url));
                    return extraItems.length ? (
                      <Box>
                        <Text fontSize="10px" fontWeight="800" color="rgba(255,255,255,0.52)" textTransform="uppercase" letterSpacing="0.09em" px={3} mb={1}>
                          More
                        </Text>
                        <SidebarAccordion
                          items={extraItems}
                          onClick={onItemClick}
                          onLeafClick={handleLeafItemClick}
                          activeItemId={effectiveActiveItemId}
                          expandedPath={expandedPath}
                        />
                      </Box>
                    ) : null;
                  })()}
                </VStack>
              )}
              {footerItems.length > 0 && (
                <>
                  <Divider my={3} borderColor="rgba(255,255,255,0.12)" />
                  <Text
                    fontSize="10px"
                    fontWeight="800"
                    color="rgba(255,255,255,0.52)"
                    textTransform="uppercase"
                    letterSpacing="0.09em"
                    px={3}
                    mb={1}
                  >
                    Preferences
                  </Text>
                  <SidebarAccordion
                    items={footerItems}
                    onClick={onItemClick}
                    onLeafClick={handleLeafItemClick}
                    activeItemId={effectiveActiveItemId}
                    expandedPath={expandedPath}
                  />
                </>
              )}
            </DrawerBody>
            {user && (
              <DrawerFooter
                px={3.5}
                pt={3}
                pb="max(env(safe-area-inset-bottom, 0px), 16px)"
                borderTop="1px solid"
                borderColor="rgba(255,255,255,0.12)"
                bg="rgba(0,0,0,0.24)"
                backdropFilter="blur(12px)"
                flexDirection="column"
                alignItems="stretch"
                gap={2.5}
                flexShrink={0}
              >
                <Flex
                  as="button"
                  type="button"
                  w="full"
                  align="center"
                  gap={3}
                  p={2.5}
                  borderRadius="16px"
                  bg="rgba(255,255,255,0.08)"
                  border="1px solid"
                  borderColor="rgba(255,255,255,0.12)"
                  textAlign="left"
                  transition="all 0.16s ease"
                  _hover={{ bg: "rgba(255,255,255,0.14)" }}
                  _active={{ transform: "scale(0.98)" }}
                  onClick={() => {
                    setOpenMobileSideDrawer(false);
                    router.push("/dashboard/user-profile");
                  }}
                >
                  <Box
                    p="2px"
                    borderRadius="full"
                    bg="rgba(255,255,255,0.22)"
                    flexShrink={0}
                  >
                    <PrivateAvatar
                      src={user?.pic?.url || undefined}
                      name={user?.name || user?.username}
                      size="sm"
                      w="38px"
                      h="38px"
                      borderRadius="full"
                      bg="rgba(255,255,255,0.18)"
                      color="white"
                      fontWeight="800"
                    />
                  </Box>
                  <Box minW={0} flex={1}>
                    <Text fontSize="14px" fontWeight="700" color="white" lineHeight="1.2" noOfLines={1}>
                      {user?.name || user?.username}
                    </Text>
                    <Box
                      display="inline-flex"
                      alignItems="center"
                      mt={1}
                      px={2}
                      py="2px"
                      borderRadius="full"
                      bg="rgba(255,255,255,0.14)"
                    >
                      <Text
                        fontSize="10px"
                        fontWeight="700"
                        letterSpacing="0.05em"
                        textTransform="uppercase"
                        color="rgba(255,255,255,0.9)"
                        noOfLines={1}
                      >
                        {formatRoleLabel(user?.role)}
                      </Text>
                    </Box>
                  </Box>
                  <Icon as={FiChevronRight} boxSize={4} color="rgba(255,255,255,0.6)" flexShrink={0} />
                </Flex>

                <HStack spacing={3} w="full">
                  <Button
                    h="46px"
                    flex={1}
                    variant="ghost"
                    color="white"
                    bg="rgba(255,255,255,0.14)"
                    border="1px solid"
                    borderColor="rgba(255,255,255,0.22)"
                    _hover={{ bg: "rgba(255,255,255,0.24)" }}
                    _active={{ transform: "scale(0.97)" }}
                    leftIcon={<FiUser size={16} />}
                    borderRadius="14px"
                    fontSize="13px"
                    fontWeight="700"
                    onClick={() => {
                      setOpenMobileSideDrawer(false);
                      router.push("/dashboard/user-profile");
                    }}
                  >
                    Profile
                  </Button>
                  <Button
                    h="46px"
                    flex={1}
                    variant="ghost"
                    color="white"
                    bg="rgba(220,38,38,0.38)"
                    border="1px solid"
                    borderColor="rgba(254,202,202,0.4)"
                    _hover={{ bg: "rgba(220,38,38,0.55)", color: "white" }}
                    _active={{ transform: "scale(0.97)" }}
                    leftIcon={<FiLogOut size={16} />}
                    borderRadius="14px"
                    fontSize="13px"
                    fontWeight="700"
                    onClick={() => {
                      setOpenMobileSideDrawer(false);
                      doLogout();
                      router.push(authentication.login);
                    }}
                  >
                    Logout
                  </Button>
                </HStack>
              </DrawerFooter>
            )}
          </DrawerContent>
        </Drawer>

        <Box
          display={{ base: "none", xl: "flex" }}
          flexDirection="column"
          pos="fixed"
          top={0}
          bottom={0}
          left={0}
          width={isCollapsed ? mediumSidebarWidth : sidebarWidth}
          h="100dvh"
          transition="width 0.3s ease"
          zIndex={1000}
          bg={userThemeColor || "transparent"}
          bgImage={sidebarGradientDark}
          borderRight="1px solid"
          borderRightColor={BORDER_COLOR}
          boxShadow="4px 0 24px rgba(0,0,0,0.3)"
          overflow="hidden"
          style={cssVars}
        >
          <Box
            flexShrink={0}
            zIndex={200}
            bg="transparent"
            borderBottom="1px solid"
            borderBottomColor={BORDER_COLOR}
          >
            <SidebarLogo />
          </Box>

          <Box
            flex="1"
            minH={0}
            overflowY="auto"
            overflowX="hidden"
            pt={isSuperadmin ? 3 : 2}
            pb={4}
            sx={{
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(255,255,255,0.28) transparent",
              "&::-webkit-scrollbar": { width: "5px" },
              "&::-webkit-scrollbar-track": { background: "transparent" },
              "&::-webkit-scrollbar-thumb": {
                background: "rgba(255,255,255,0.28)",
                borderRadius: "9999px",
              },
              "&::-webkit-scrollbar-thumb:hover": {
                background: "rgba(255,255,255,0.45)",
              },
              maskImage: "linear-gradient(to bottom, black 0%, black 92%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 92%, transparent 100%)",
            }}
          >
            {isSuperadmin && !isCollapsed && (
              <Text
                fontSize="10px"
                fontWeight="800"
                color="rgba(255,255,255,0.5)"
                textTransform="uppercase"
                letterSpacing="0.12em"
                px={5}
                pb={2}
              >
                Platform Control
              </Text>
            )}
            {isCollapsed ? (
              <VStack align="stretch" spacing={1} px={1.5}>
                {sidebarData.map((item) => (
                  <SidebarPopover
                    key={item.id}
                    item={item}
                    depth={0}
                    onClick={onItemClick}
                    onLeafClick={handleLeafItemClick}
                    isCollapsed={isCollapsed}
                    activeItemId={effectiveActiveItemId}
                  />
                ))}
              </VStack>
            ) : (
              <SidebarAccordion
                items={sidebarData}
                onClick={onItemClick}
                onLeafClick={handleLeafItemClick}
                activeItemId={effectiveActiveItemId}
                expandedPath={expandedPath}
              />
            )}
          </Box>

          {footerItems.length > 0 && (
            <Box
              flexShrink={0}
              width="100%"
              pt={2}
              pb={3}
              zIndex={11}
              overflowX="hidden"
              bg="transparent"
              borderTop="1px solid"
              borderTopColor={BORDER_COLOR}
            >
              {isCollapsed ? (
                <VStack align="stretch" spacing={1} px={1.5}>
                  {footerItems.map((item) => (
                    <SidebarPopover
                      key={item.id}
                      item={item}
                      depth={0}
                      onClick={onItemClick}
                      onLeafClick={handleLeafItemClick}
                      isCollapsed={isCollapsed}
                      activeItemId={effectiveActiveItemId}
                    />
                  ))}
                </VStack>
              ) : (
                <SidebarAccordion
                  items={footerItems}
                  onClick={onItemClick}
                  onLeafClick={handleLeafItemClick}
                  activeItemId={effectiveActiveItemId}
                  expandedPath={expandedPath}
                />
              )}
              {isSuperadmin && user && (
                <Box px={isCollapsed ? 1.5 : 3} pt={2}>
                  {isCollapsed ? (
                    <Tooltip label={`${user?.name || "Super Admin"} · Account`} placement="right" hasArrow>
                      <Flex
                        as="button"
                        type="button"
                        w="full"
                        justify="center"
                        py={2}
                        borderRadius="12px"
                        bg="rgba(255,255,255,0.08)"
                        _hover={{ bg: "rgba(255,255,255,0.16)" }}
                        onClick={() => router.push("/dashboard/user-profile")}
                      >
                        <PrivateAvatar
                          src={user?.pic?.url || undefined}
                          name={user?.name}
                          size="xs"
                          borderRadius="full"
                          bg="whiteAlpha.300"
                          color="white"
                        />
                      </Flex>
                    </Tooltip>
                  ) : (
                    <Flex
                      as="button"
                      type="button"
                      w="full"
                      textAlign="left"
                      p={2.5}
                      borderRadius="14px"
                      bg="rgba(255,255,255,0.07)"
                      borderWidth="1px"
                      borderColor="rgba(255,255,255,0.1)"
                      _hover={{ bg: "rgba(255,255,255,0.12)" }}
                      transition="all 0.15s ease"
                      onClick={() => router.push("/dashboard/user-profile")}
                    >
                      <HStack spacing={2.5} minW={0} w="full">
                        <PrivateAvatar
                          src={user?.pic?.url || undefined}
                          name={user?.name}
                          size="sm"
                          borderRadius="xl"
                          bg="whiteAlpha.300"
                          color="white"
                          flexShrink={0}
                        />
                        <Box minW={0} flex={1}>
                          <Text fontSize="xs" fontWeight="700" color="white" noOfLines={1}>
                            {user?.name || user?.username}
                          </Text>
                          <Text fontSize="10px" color="rgba(255,255,255,0.65)" noOfLines={1}>
                            {formatRoleLabel(user?.role)}
                          </Text>
                        </Box>
                      </HStack>
                    </Flex>
                  )}
                </Box>
              )}
            </Box>
          )}
        </Box>
      </>
    );
  },
);

export default SidebarLayout;
