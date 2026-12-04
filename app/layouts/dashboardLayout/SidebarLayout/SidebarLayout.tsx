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
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerOverlay,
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
  normalizeHexColor,
  resolveModuleColorEntry,
} from "../../../theme/theme";
import { FaCircle } from "react-icons/fa";
import { FiLogOut, FiUser } from "react-icons/fi";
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

const getModuleVisualTokens = (
  itemName: string,
  sidebarColors: Record<string, { light: string; dark: string }> | undefined,
  isDark: boolean,
  fallbackAccent: string,
) => {
  const entry = sidebarColors?.[itemName];
  if (!entry?.light && !entry?.dark) {
    return {
      hasCustomColor: false,
      rawHex: null as string | null,
      accentHex: fallbackAccent,
      activeBg: ACTIVE_BG,
      hoverBg: HOVER_BG,
      activeShadow: "0 4px 12px rgba(0,0,0,0.22)",
      iconFilter: "drop-shadow(0 0 6px rgba(255,255,255,0.55))",
    };
  }

  const rawHex = normalizeHexColor(
    isDark ? entry.dark || entry.light : entry.light || entry.dark,
  );
  const accentHex = getReadableSidebarAccent(rawHex);
  return {
    hasCustomColor: true,
    rawHex,
    accentHex,
    activeBg: `linear-gradient(90deg, ${hexToRgba(accentHex, 0.30)} 0%, ${hexToRgba(accentHex, 0.14)} 100%)`,
    hoverBg: hexToRgba(accentHex, 0.16),
    activeShadow: `0 4px 14px ${hexToRgba(accentHex, 0.28)}`,
    iconFilter: `drop-shadow(0 0 8px ${hexToRgba(accentHex, 0.7)})`,
  };
};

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
    const { colorMode } = useColorMode();
    const isDark = colorMode === "dark";
    const [isPopoverOpen, setIsPopoverOpen] = useState(false);
    const theme = useTheme();
    const primaryColor = ((theme.colors?.brand || {}) as Record<number, string>)[500]
      || themeConfig.colors.custom.light.primary;
    const itemIsActive = checkIsActive(item, activeItemId);
    const isLeaf = !item.children || item.children.length === 0;
    const moduleTokens = getModuleVisualTokens(
      item.name,
      themeConfig.sidebarColors as Record<string, { light: string; dark: string }>,
      isDark,
      primaryColor,
    );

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
        data-module-color={moduleTokens.rawHex || undefined}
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
          py={depth === 0 ? 2.5 : 2}
          px={depth === 0 && isCollapsed ? 0 : 3}
          mx={1}
          bg={itemIsActive ? (moduleTokens.hasCustomColor ? moduleTokens.activeBg : "rgba(255,255,255,0.18)") : "transparent"}
          boxShadow={itemIsActive ? moduleTokens.activeShadow : "none"}
          color={itemIsActive ? ACTIVE_TEXT : INACTIVE_TEXT}
          fontWeight={itemIsActive ? "600" : "400"}
          fontSize="sm"
          transition="all 0.15s ease"
          borderRadius="12px"
          borderLeft={itemIsActive ? "3px solid" : "3px solid transparent"}
          borderColor={itemIsActive ? moduleTokens.accentHex : "transparent"}
          position="relative"
          _hover={{
            bg: moduleTokens.hasCustomColor ? moduleTokens.hoverBg : "rgba(255,255,255,0.12)",
            borderColor: moduleTokens.hasCustomColor ? moduleTokens.accentHex : "transparent",
            transform: depth === 0 && isCollapsed ? "scale(1.04)" : "translateX(4px)",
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
              moduleTokens.hasCustomColor ? moduleTokens.accentHex : null,
              moduleTokens.iconFilter,
            )}
          </Box>
          {depth === 0 && isCollapsed && moduleTokens.hasCustomColor && (
            <Box
              position="absolute"
              top="6px"
              right="8px"
              w="6px"
              h="6px"
              borderRadius="full"
              bg={moduleTokens.rawHex || moduleTokens.accentHex}
              border="1px solid rgba(255,255,255,0.8)"
            />
          )}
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
              <HStack spacing={1.5}>
                {moduleTokens.hasCustomColor && (
                  <Box
                    w="7px"
                    h="7px"
                    borderRadius="full"
                    bg={moduleTokens.rawHex || moduleTokens.accentHex}
                    border="1px solid rgba(255,255,255,0.75)"
                  />
                )}
                {item.children && <ChevronRightIcon color={ICON_INACTIVE} />}
              </HStack>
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
    const { colorMode } = useColorMode();
    const isDark = colorMode === "dark";
    const theme = useTheme();
    const primaryColor = ((theme.colors?.brand || {}) as Record<number, string>)[500]
      || themeConfig.colors.custom.light.primary;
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
          const moduleTokens = getModuleVisualTokens(
            item.name,
            themeConfig.sidebarColors as Record<string, { light: string; dark: string }>,
            isDark,
            primaryColor,
          );

          return (
            <AccordionItem key={item.id} border="none" width="100%">
              {() => (
                <>
                  <AccordionButton
                    data-sidebar-item={item.url}
                    data-module-color={moduleTokens.rawHex || undefined}
                    my={0.5}
                    px={3}
                    py={2.5}
                    borderRadius="8px"
                    bg={itemIsActive ? moduleTokens.activeBg : "transparent"}
                    boxShadow={itemIsActive && moduleTokens.hasCustomColor ? moduleTokens.activeShadow : "none"}
                    color={itemIsActive ? ACTIVE_TEXT : INACTIVE_TEXT}
                    fontWeight={itemIsActive ? "600" : "400"}
                    fontSize="sm"
                    transition="all 0.15s ease"
                    _focus={{ boxShadow: "none" }}
                    _hover={{
                      bg: itemIsActive && moduleTokens.hasCustomColor ? moduleTokens.activeBg : moduleTokens.hoverBg,
                      color: ACTIVE_TEXT,
                      borderColor: moduleTokens.hasCustomColor ? moduleTokens.accentHex : itemIsActive ? primaryColor : "transparent",
                    }}
                    borderLeft={
                      itemIsActive ? "3px solid" : "3px solid transparent"
                    }
                    borderColor={itemIsActive ? moduleTokens.accentHex : "transparent"}
                    borderRightRadius="8px"
                    borderLeftRadius={itemIsActive ? "0" : "8px"}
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
                            moduleTokens.hasCustomColor ? moduleTokens.accentHex : null,
                            moduleTokens.iconFilter,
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
                      <HStack spacing={2} flexShrink={0}>
                        {moduleTokens.hasCustomColor && (
                          <Box
                            w="8px"
                            h="8px"
                            borderRadius="full"
                            bg={moduleTokens.rawHex || moduleTokens.accentHex}
                            border="1.5px solid rgba(255,255,255,0.75)"
                            boxShadow={`0 0 8px ${hexToRgba(moduleTokens.accentHex, 0.7)}`}
                          />
                        )}
                        {item.children && (
                          <AccordionIcon color={ICON_INACTIVE} fontSize="14px" />
                        )}
                      </HStack>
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
    const syncedCompanyUserRef = useRef<string | null>(null);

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

      const userKey = String(user?._id || user?.id || user?.username || "");
      const companyColors = user?.companyDetails?.sidebarColors;
      if (
        !isSuperadmin &&
        userKey &&
        syncedCompanyUserRef.current !== userKey &&
        companyColors &&
        Object.keys(companyColors).length > 0
      ) {
        syncedCompanyUserRef.current = userKey;
        const currentStoreColors = themeConfig.sidebarColors || {};
        if (Object.keys(currentStoreColors).length === 0) {
          stores.themeStore.setSidebarColors(companyColors);
        }
      }
    }, [isSuperadmin, themeConfig.sidebarColors, user]);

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

    const activeModuleColor = useMemo(() => {
      const colorsMap = themeConfig.sidebarColors as Record<string, { light: string; dark: string }> | undefined;
      if (!colorsMap) return null;

      const allItems = [...sidebarData, ...footerItems];
      const findActiveItem = (items: SidebarItem[]): SidebarItem | null => {
        for (const item of items) {
          if (item.id === effectiveActiveItemId) return item;
          if (item.children) {
            const foundChild = findActiveItem(item.children);
            if (foundChild) return foundChild;
          }
        }
        return null;
      };

      const matchedItem = findActiveItem(allItems);
      if (matchedItem && colorsMap[matchedItem.name]) {
        return colorsMap[matchedItem.name];
      }

      const fallbackEntry = resolveModuleColorEntry(pathname, colorsMap, isSuperadmin);
      if (fallbackEntry) {
        return fallbackEntry.color;
      }

      return null;
    }, [effectiveActiveItemId, footerItems, isSuperadmin, pathname, sidebarData, themeConfig.sidebarColors]);

    const activeModuleHex = activeModuleColor
      ? isDark
        ? activeModuleColor.dark || activeModuleColor.light
        : activeModuleColor.light || activeModuleColor.dark
      : null;

    const sidebarGradient = userThemeColor
      ? `linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.4) 100%)`
      : activeModuleHex
        ? createTintedDarkGradient(activeModuleHex, isDark)
        : `linear-gradient(180deg, ${brandScale[900] || "#1a0533"} 0%, ${accentScale[800] || brandScale[700] || "#2d1b69"} 45%, ${brandScale[600] || "#4a1d96"} 100%)`;

    const sidebarGradientDark = userThemeColor
      ? `linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.6) 100%)`
      : activeModuleHex
        ? createTintedDarkGradient(activeModuleHex, isDark)
        : `linear-gradient(180deg, #12021f 0%, ${brandScale[900] || "#1e0a4a"} 52%, ${accentScale[800] || brandScale[800] || "#3b0764"} 100%)`;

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
          onClose={() => setOpenMobileSideDrawer(false)}
        >
          <DrawerOverlay backdropFilter="blur(4px)" bg="blackAlpha.600" />
          <DrawerContent
            bg={userThemeColor || "transparent"}
            bgImage={sidebarGradient}
            maxW="320px"
            borderTopRightRadius="24px"
            borderBottomRightRadius="24px"
            overflow="hidden"
            style={cssVars}
          >
            <DrawerCloseButton
              zIndex={20}
              top={3.5}
              right={3.5}
              size="md"
              borderRadius="full"
              bg="rgba(255,255,255,0.16)"
              color="white"
              _hover={{ color: "white", bg: "rgba(255,255,255,0.28)" }}
              _focus={{ boxShadow: "none" }}
            />
            <SidebarLogo showBrand />
            <DrawerBody px={3} py={4} className="customScrollBar">
              {isSuperadmin && (
                <Box mb={4} px={1}>
                  <Text
                    fontSize="10px"
                    fontWeight="700"
                    color="rgba(255,255,255,0.65)"
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    mb={2}
                  >
                    Active Company Scope
                  </Text>
                  <HeaderCompanySelector compact />
                </Box>
              )}
              <SidebarAccordion
                items={sidebarData}
                onClick={onItemClick}
                onLeafClick={handleLeafItemClick}
                activeItemId={effectiveActiveItemId}
                expandedPath={expandedPath}
              />
              {footerItems.length > 0 && (
                <>
                  <Divider my={3} borderColor="rgba(255,255,255,0.12)" />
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
                px={4}
                py={3.5}
                borderTop="1px solid"
                borderColor="rgba(255,255,255,0.12)"
                bg="rgba(0,0,0,0.18)"
                flexDirection="column"
                alignItems="stretch"
                gap={3}
              >
                <HStack spacing={3} minW={0}>
                  <PrivateAvatar
                    src={user?.pic?.url || undefined}
                    name={user?.name}
                    size="sm"
                    borderRadius="full"
                    bg="whiteAlpha.300"
                    color="white"
                  />
                  <Box minW={0} flex={1}>
                    <Text fontSize="sm" fontWeight="700" color="white" noOfLines={1}>
                      {user?.name || user?.username}
                    </Text>
                    <Text fontSize="xs" color="rgba(255,255,255,0.7)" noOfLines={1}>
                      {formatRoleLabel(user?.role)}
                    </Text>
                  </Box>
                </HStack>
                <HStack spacing={2}>
                  <Button
                    size="sm"
                    flex={1}
                    variant="ghost"
                    color="white"
                    bg="rgba(255,255,255,0.12)"
                    _hover={{ bg: "rgba(255,255,255,0.22)" }}
                    leftIcon={<FiUser />}
                    borderRadius="xl"
                    onClick={() => {
                      setOpenMobileSideDrawer(false);
                      router.push("/dashboard/user-profile");
                    }}
                  >
                    Profile
                  </Button>
                  <Button
                    size="sm"
                    flex={1}
                    variant="ghost"
                    color="red.200"
                    bg="rgba(239,68,68,0.16)"
                    _hover={{ bg: "rgba(239,68,68,0.28)", color: "white" }}
                    leftIcon={<FiLogOut />}
                    borderRadius="xl"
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
            className="customScrollBar"
            pt={2}
            pb={3}
          >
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
            </Box>
          )}
        </Box>
      </>
    );
  },
);

export default SidebarLayout;
