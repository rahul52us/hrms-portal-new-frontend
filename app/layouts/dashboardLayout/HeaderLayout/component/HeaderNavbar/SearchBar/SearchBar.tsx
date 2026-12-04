"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Flex,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  List,
  ListItem,
  Text,
  useBreakpointValue,
  useColorModeValue,
  useTheme,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import Link from "next/link";
import { FiSearch, FiX } from "react-icons/fi";
import {
  getSidebarDataByRole,
  getSidebarFooterDataByRole,
} from "../../../../SidebarLayout/utils/SidebarItems";
import stores from "@/app/store/stores";
import { hasPermission } from "@/app/config/utils/permissions";

const flattenSidebarItems = (items: any[]): any[] =>
  items.flatMap((item) => [
    item,
    ...(Array.isArray(item.children) ? flattenSidebarItems(item.children) : []),
  ]);

const SearchBar = observer(() => {
  const isCompact = useBreakpointValue({ base: true, md: false }) ?? false;
  const searchPlaceholder =
    useBreakpointValue({ base: "Search...", sm: "Search pages..." }) ?? "Search pages...";
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const user = stores.auth.user;
  const theme = useTheme();
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const focusGlowColor = brandScale[500] ? `${brandScale[500]}24` : "rgba(59, 130, 246, 0.14)";

  const iconColor = useColorModeValue("gray.400", "gray.500");
  const inputBg = useColorModeValue("gray.100", "whiteAlpha.100");
  const inputHoverBg = useColorModeValue("gray.200", "whiteAlpha.150");
  const inputFocusBg = useColorModeValue("white", "gray.800");
  const inputBorder = useColorModeValue("gray.200", "whiteAlpha.150");
  const focusBorder = useColorModeValue("blue.400", "blue.400");
  const dropdownBg = useColorModeValue("white", "gray.900");
  const dropdownBorder = useColorModeValue("gray.200", "whiteAlpha.200");
  const itemHoverBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const itemBorderColor = useColorModeValue("gray.100", "whiteAlpha.100");
  const itemTextColor = useColorModeValue("gray.800", "white");
  const mutedTextColor = useColorModeValue("gray.500", "gray.400");
  const iconBadgeBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const iconBadgeColor = useColorModeValue("blue.600", "blue.300");

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const accessibleItems = useMemo(() => {
    const roles = user?.role
      ? Array.from(new Set([user.role, String(user.role).toLowerCase()]))
      : ["admin"];
    const rawItems = [
      ...getSidebarDataByRole(roles, user),
      ...getSidebarFooterDataByRole(roles, user),
    ];
    return flattenSidebarItems(rawItems).filter(
      (item: any) => !item.permissionKey || hasPermission(user, item.permissionKey)
    );
  }, [user]);

  const trimmedQuery = searchQuery.trim();

  const results = useMemo(() => {
    if (!trimmedQuery) return [];
    const needle = trimmedQuery.toLowerCase();
    return accessibleItems.filter(
      (item: any) =>
        item?.name?.toLowerCase()?.includes(needle) ||
        item?.url?.toLowerCase()?.includes(needle)
    );
  }, [accessibleItems, trimmedQuery]);

  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text;

    const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = text.split(new RegExp(`(${escaped})`, "gi"));

    return parts.map((part, index) =>
      part.toLowerCase() === query.trim().toLowerCase() ? (
        <Text as="span" key={index} color="blue.500" fontWeight="bold">
          {part}
        </Text>
      ) : (
        <Text as="span" key={index}>
          {part}
        </Text>
      )
    );
  };

  return (
    <Box
      position="relative"
      width="100%"
      maxW={{ base: "full", md: "320px", xl: "360px" }}
      ref={dropdownRef}
    >
      <InputGroup size="md">
        <InputLeftElement h={{ base: "36px", sm: "38px", md: "40px" }} w={{ base: 8, md: 10 }} pointerEvents="none">
          <Icon as={FiSearch} color={iconColor} boxSize={isCompact ? 3.5 : 4} />
        </InputLeftElement>
        <Input
          placeholder={searchPlaceholder}
          bg={inputBg}
          border="1px solid"
          borderColor={inputBorder}
          _hover={{ bg: inputHoverBg }}
          _focus={{
            bg: inputFocusBg,
            borderColor: focusBorder,
            boxShadow: `0 0 0 3px ${focusGlowColor}`,
          }}
          borderRadius="full"
          h={{ base: "36px", sm: "38px", md: "40px" }}
          pl={{ base: 8, md: 10 }}
          pr={trimmedQuery ? 8 : 3}
          fontSize={{ base: "xs", sm: "sm" }}
          fontWeight="500"
          transition="all 0.2s ease"
          value={searchQuery}
          onFocus={() => {
            if (trimmedQuery) setIsOpen(true);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setSearchQuery(val);
            setIsOpen(Boolean(val.trim()));
          }}
        />
        {trimmedQuery ? (
          <InputRightElement h={{ base: "36px", sm: "38px", md: "40px" }}>
            <IconButton
              aria-label="Clear search"
              icon={<FiX size={14} />}
              size="xs"
              variant="ghost"
              isRound
              color={mutedTextColor}
              onClick={() => {
                setSearchQuery("");
                setIsOpen(false);
              }}
            />
          </InputRightElement>
        ) : null}
      </InputGroup>

      {isOpen && trimmedQuery && (
        <List
          bg={dropdownBg}
          mt={2}
          borderRadius="2xl"
          boxShadow="xl"
          position="absolute"
          top="100%"
          left={0}
          width="100%"
          minW={{ base: "240px", sm: "280px" }}
          maxW="calc(100vw - 24px)"
          zIndex={1500}
          border="1px solid"
          borderColor={dropdownBorder}
          maxHeight="300px"
          overflowY="auto"
          overflowX="hidden"
          className="customScrollBar"
          py={1.5}
        >
          {results.length > 0 ? (
            results.map((result: any, index: number) => (
              <ListItem
                key={`${result.id}-${result.url}`}
                px={3.5}
                py={2.5}
                _hover={{ bg: itemHoverBg }}
                borderBottom={index < results.length - 1 ? "1px solid" : "none"}
                borderColor={itemBorderColor}
                transition="background 0.15s ease"
              >
                <Link
                  href={result.url}
                  onClick={() => {
                    setSearchQuery("");
                    setIsOpen(false);
                  }}
                >
                  <Flex align="center" gap={3} minW={0}>
                    <Flex
                      w="32px"
                      h="32px"
                      borderRadius="lg"
                      bg={iconBadgeBg}
                      color={iconBadgeColor}
                      align="center"
                      justify="center"
                      flexShrink={0}
                      fontSize="16px"
                    >
                      {result.icon}
                    </Flex>
                    <Box minW={0} flex="1">
                      <Text
                        fontWeight="600"
                        fontSize="sm"
                        color={itemTextColor}
                        noOfLines={1}
                      >
                        {highlightText(result.name, searchQuery)}
                      </Text>
                      <Text fontSize="xs" color={mutedTextColor} noOfLines={1}>
                        {result.url}
                      </Text>
                    </Box>
                  </Flex>
                </Link>
              </ListItem>
            ))
          ) : (
            <ListItem px={4} py={4} textAlign="center">
              <Text fontSize="xs" fontWeight="600" color={mutedTextColor}>
                No pages match &ldquo;{trimmedQuery}&rdquo;
              </Text>
            </ListItem>
          )}
        </List>
      )}
    </Box>
  );
});

export default SearchBar;
