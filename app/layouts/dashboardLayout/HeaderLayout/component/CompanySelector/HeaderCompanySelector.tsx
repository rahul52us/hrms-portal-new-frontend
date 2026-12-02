"use client";
import { PrivateImage } from "@/app/component/common/PrivateImage";

import {
  Box,
  Divider,
  Flex,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Text,
  useColorModeValue,
  useTheme,
  VStack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiBriefcase,
  FiCheck,
  FiChevronDown,
  FiSearch,
  FiStar,
  FiX,
} from "react-icons/fi";
import stores from "../../../../../store/stores";

/* ─── Scrollbar global styles (injected once) ─── */
if (typeof document !== "undefined") {
  const styleId = "__company-selector-scrollbar__";
  if (!document.getElementById(styleId)) {
    const s = document.createElement("style");
    s.id = styleId;
    s.innerHTML = `
      .company-list-scroll::-webkit-scrollbar { width: 4px; }
      .company-list-scroll::-webkit-scrollbar-track { background: transparent; }
      .company-list-scroll::-webkit-scrollbar-thumb {
        border-radius: 99px;
        background: var(--chakra-colors-gray-600, #4A5568);
      }
      .company-list-scroll::-webkit-scrollbar-thumb:hover {
        background: var(--chakra-colors-purple-500, #805AD5);
      }
    `;
    document.head.appendChild(s);
  }
}

const getCompanyInitials = (name?: string) => {
  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return "CO";
};

/* ─── Company avatar with optional online dot ─── */
const CompanyAvatar = ({
  company,
  size = 32,
  showOnlineDot = false,
  compact = false,
}: {
  company: any;
  size?: number;
  showOnlineDot?: boolean;
  compact?: boolean;
}) => {
  const dotBorder = useColorModeValue("white", "gray.800");
  const theme = useTheme();
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const accentScale = (theme.colors?.purple || {}) as Record<number, string>;
  const primaryStart = brandScale[500] || "#2563EB";
  const primaryEnd = accentScale[600] || brandScale[700] || "#6366F1";
  const initials = getCompanyInitials(company?.company_name);

  return (
    <Box position="relative" flexShrink={0}>
      {company?.logo?.url ? (
        <PrivateImage
          src={company.logo.url}
          alt={company.company_name}
          boxSize={`${size}px`}
          borderRadius="10px"
          objectFit="cover"
          border="1px solid"
          borderColor={compact ? "whiteAlpha.300" : "blackAlpha.100"}
        />
      ) : (
        <Flex
          w={`${size}px`}
          h={`${size}px`}
          borderRadius="10px"
          bgGradient={`linear(135deg, ${primaryStart}, ${primaryEnd})`}
          color="white"
          fontWeight="800"
          fontSize={size <= 30 ? "11px" : "12px"}
          letterSpacing="0.03em"
          align="center"
          justify="center"
          boxShadow={`0 4px 10px ${primaryStart}40`}
          userSelect="none"
        >
          {company?.company_name ? initials : <FiBriefcase size={14} />}
        </Flex>
      )}
      {showOnlineDot && (
        <Box
          position="absolute"
          bottom="-1px"
          right="-1px"
          w="9px"
          h="9px"
          bg="green.400"
          borderRadius="full"
          border="2px solid"
          borderColor={compact ? "gray.900" : dotBorder}
        />
      )}
    </Box>
  );
};

/* ─── Tiny colored chip/badge ─── */
const Chip = ({
  icon,
  label,
  colorScheme,
}: {
  icon?: React.ReactNode;
  label: string;
  colorScheme: "green" | "yellow" | "purple";
}) => {
  const greenBg = useColorModeValue("green.50", "rgba(34, 197, 94, 0.16)");
  const greenColor = useColorModeValue("green.700", "green.300");
  const yellowBg = useColorModeValue("orange.50", "rgba(245, 158, 11, 0.16)");
  const yellowColor = useColorModeValue("orange.700", "yellow.300");
  const purpleBg = useColorModeValue("blue.50", "rgba(99, 102, 241, 0.18)");
  const purpleColor = useColorModeValue("blue.700", "blue.300");

  const styles = {
    green: { bg: greenBg, color: greenColor },
    yellow: { bg: yellowBg, color: yellowColor },
    purple: { bg: purpleBg, color: purpleColor },
  };
  const { bg, color } = styles[colorScheme];
  return (
    <HStack spacing="4px" px={2} py="2px" borderRadius="full" bg={bg} display="inline-flex">
      {icon}
      <Text fontSize="10px" fontWeight="700" color={color} letterSpacing="0.2px">
        {label}
      </Text>
    </HStack>
  );
};

/* ─── Company row inside the dropdown list ─── */
const CompanyRow = ({
  company,
  isSelected,
  onSelect,
}: {
  company: any;
  isSelected: boolean;
  onSelect: () => void;
}) => {
  const hoverBg       = useColorModeValue("gray.100", "whiteAlpha.50");
  const selectedBg    = useColorModeValue("blue.50", "whiteAlpha.100");
  const selectedBorder = useColorModeValue("blue.200", "whiteAlpha.200");
  const nameColor     = useColorModeValue("gray.800", "white");
  const selectedName  = useColorModeValue("blue.700", "blue.300");
  const emailColor    = useColorModeValue("gray.500", "gray.400");
  const checkBg       = useColorModeValue("blue.500", "blue.400");

  return (
    <HStack
      as="button"
      type="button"
      w="full"
      spacing={3}
      px={3}
      py={2.5}
      borderRadius="xl"
      bg={isSelected ? selectedBg : "transparent"}
      border="1px solid"
      borderColor={isSelected ? selectedBorder : "transparent"}
      _hover={{ bg: isSelected ? selectedBg : hoverBg }}
      onClick={onSelect}
      transition="all 0.15s ease"
      align="center"
      cursor="pointer"
    >
      <CompanyAvatar company={company} size={36} showOnlineDot={isSelected} />

      <VStack spacing={0.5} align="start" flex={1} minW={0}>
        <Text
          fontSize="13px"
          fontWeight="700"
          color={isSelected ? selectedName : nameColor}
          noOfLines={1}
        >
          {company.company_name}
        </Text>
        {company.companyEmail && (
          <Text fontSize="11px" color={emailColor} noOfLines={1}>
            {company.companyEmail}
          </Text>
        )}
        {(isSelected || company.isPremium) && (
          <HStack spacing={1.5} pt="2px">
            {isSelected && (
              <Chip
                icon={<Box w="5px" h="5px" bg="green.500" borderRadius="full" />}
                label="Active"
                colorScheme="green"
              />
            )}
            {company.isPremium && (
              <Chip icon={<FiStar size={9} />} label="Premium" colorScheme="yellow" />
            )}
          </HStack>
        )}
      </VStack>

      {isSelected && (
        <Box
          w="22px"
          h="22px"
          bg={checkBg}
          borderRadius="full"
          display="flex"
          alignItems="center"
          justifyContent="center"
          flexShrink={0}
        >
          <Icon as={FiCheck} boxSize="12px" color="white" />
        </Box>
      )}
    </HStack>
  );
};

/* ─── Main component ─── */
const HeaderCompanySelector = observer(({ compact = false }: { compact?: boolean }) => {
  const { auth, companyStore } = stores;
  const theme = useTheme();
  const role = String(auth.role || auth.user?.role || "").toLowerCase();
  const isSuperadmin = role === "superadmin";
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;

  const companies        = companyStore.companies.data || [];
  const selectedCompanyId = companyStore.getActiveCompanyId();

  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen]           = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  /* ── colour tokens ── */
  const triggerBg           = useColorModeValue("gray.100", "whiteAlpha.50");
  const triggerHoverBg      = useColorModeValue("gray.200", "whiteAlpha.100");
  const triggerActiveBorder = useColorModeValue(brandScale[400] || "blue.400", brandScale[500] || "blue.500");
  const triggerActiveShadow = useColorModeValue(
    `0 0 0 3px ${(brandScale[500] || "#2563EB")}26`,
    `0 0 0 3px ${(brandScale[500] || "#2563EB")}33`
  );
  const popoverBg      = useColorModeValue("white", "#1a1a1f");
  const popoverBorder  = useColorModeValue("gray.200", "whiteAlpha.100");
  const labelColor     = useColorModeValue("gray.500", "gray.400");
  const nameColor      = useColorModeValue("gray.800", "white");
  const searchBg       = useColorModeValue("gray.50", "whiteAlpha.50");
  const footerBg       = useColorModeValue("gray.50", "whiteAlpha.30");
  const sectionLabel   = useColorModeValue("gray.400", "gray.500");
  const mutedColor     = useColorModeValue("gray.500", "gray.500");
  const countBg        = useColorModeValue("gray.200", "whiteAlpha.100");
  const closeBg        = useColorModeValue("gray.100", "whiteAlpha.100");
  const closeHoverBg   = useColorModeValue("gray.200", "whiteAlpha.200");
  const emptyIconBg    = useColorModeValue("gray.100", "whiteAlpha.50");
  const staticBorder   = useColorModeValue("gray.200", "whiteAlpha.100");
  const triggerBtnBg        = useColorModeValue("gray.50", "rgba(255, 255, 255, 0.06)");
  const triggerBtnBorder    = useColorModeValue("gray.200", "rgba(255, 255, 255, 0.12)");
  const triggerBtnShadow    = useColorModeValue("0 1px 3px rgba(15, 23, 42, 0.05)", "0 2px 6px rgba(0, 0, 0, 0.25)");
  const triggerBtnHoverBg   = useColorModeValue("white", "rgba(255, 255, 255, 0.1)");
  const triggerBtnHoverBorder = useColorModeValue(brandScale[300] || "blue.300", "rgba(255, 255, 255, 0.25)");
  const chevronPillBg       = useColorModeValue("white", "whiteAlpha.100");
  const chevronPillBorder   = useColorModeValue("gray.200", "whiteAlpha.150");
  const eyebrowColor        = useColorModeValue("gray.500", "gray.400");

  /* selected company */
  const selectedCompany = useMemo(
    () => companies.find((c: any) => c._id === selectedCompanyId),
    [companies, selectedCompanyId]
  );

  /* filtered + active-first sorted list */
  const filteredCompanies = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const base = q
      ? companies.filter(
          (c: any) =>
            c.company_name.toLowerCase().includes(q) ||
            c.companyEmail?.toLowerCase().includes(q)
        )
      : companies;
    return [...base].sort((a: any, b: any) =>
      a._id === selectedCompanyId ? -1 : b._id === selectedCompanyId ? 1 : 0
    );
  }, [companies, searchQuery, selectedCompanyId]);

  /* initialize */
  useEffect(() => {
    if (isSuperadmin) {
      if (!companyStore.companies.data?.length) {
        companyStore.getManagedCompanies().catch(() => undefined);
      } else {
        companyStore.initializeCompanyContext();
      }
      return;
    }
    companyStore.initializeCompanyContext();
  }, [companyStore, isSuperadmin]);

  const handleSelect = (id: string) => {
    companyStore.setSelectedCompanyId(id);
    setSearchQuery("");
    setIsOpen(false);
  };

  const handleOpen = () => {
    setIsOpen(true);
    setTimeout(() => searchRef.current?.focus(), 80);
  };

  const handleClose = () => {
    setIsOpen(false);
    setSearchQuery("");
  };

  if (!isSuperadmin && !selectedCompany) return null;

  /* ── Shared trigger button markup ── */
  const TriggerButton = (
    <HStack
      as="button"
      type="button"
      spacing={2.5}
      pl={2}
      pr={2.5}
      py="5px"
      borderRadius="2xl"
      bg={compact ? "rgba(255,255,255,0.12)" : triggerBtnBg}
      border="1px solid"
      borderColor={
        compact
          ? isOpen
            ? "rgba(255,255,255,0.45)"
            : "rgba(255,255,255,0.22)"
          : isOpen
            ? triggerActiveBorder
            : triggerBtnBorder
      }
      boxShadow={
        compact
          ? "none"
          : isOpen
            ? triggerActiveShadow
            : triggerBtnShadow
      }
      _hover={{
        bg: compact ? "rgba(255,255,255,0.18)" : triggerBtnHoverBg,
        borderColor: compact ? "rgba(255,255,255,0.38)" : triggerBtnHoverBorder,
        transform: compact ? "none" : "translateY(-1px)",
      }}
      transition="all 0.2s cubic-bezier(0.4, 0, 0.2, 1)"
      cursor="pointer"
      w={compact ? "full" : { base: "225px", xl: "245px", "2xl": "270px" }}
      minW={compact ? 0 : "220px"}
      aria-label="Select company"
    >
      <CompanyAvatar company={selectedCompany} size={30} showOnlineDot compact={compact} />
      <VStack spacing={0} align="start" flex={1} minW={0}>
        <Text
          fontSize="9px"
          fontWeight="800"
          textTransform="uppercase"
          letterSpacing="0.08em"
          color={compact ? "whiteAlpha.700" : eyebrowColor}
          lineHeight="1.1"
        >
          Company Scope
        </Text>
        <Text
          fontSize="13px"
          fontWeight="700"
          color={compact ? "white" : nameColor}
          noOfLines={1}
          textAlign="left"
          letterSpacing="-0.01em"
          lineHeight="1.25"
        >
          {selectedCompany?.company_name || "Select Company"}
        </Text>
      </VStack>
      <Flex
        w="24px"
        h="24px"
        borderRadius="lg"
        align="center"
        justify="center"
        bg={compact ? "rgba(255,255,255,0.14)" : chevronPillBg}
        border="1px solid"
        borderColor={compact ? "rgba(255,255,255,0.18)" : chevronPillBorder}
        flexShrink={0}
      >
        <Icon
          as={FiChevronDown}
          boxSize="14px"
          color={compact ? "white" : labelColor}
          transform={isOpen ? "rotate(180deg)" : "none"}
          transition="transform 0.2s"
        />
      </Flex>
    </HStack>
  );

  return (
    <HStack
      spacing={0}
      mx={compact ? 0 : { xl: 2, "2xl": 4 }}
      w={compact ? "full" : "auto"}
      display={compact ? "flex" : { base: "none", xl: "flex" }}
    >
      {isSuperadmin ? (
        <Popover
          placement="bottom-start"
          isLazy
          closeOnBlur
          isOpen={isOpen}
          onOpen={handleOpen}
          onClose={handleClose}
        >
          <PopoverTrigger>{TriggerButton}</PopoverTrigger>

          <PopoverContent
            w={compact ? "280px" : "340px"}
            maxW="calc(100vw - 24px)"
            zIndex={2000}
            bg={popoverBg}
            border="1px solid"
            borderColor={popoverBorder}
            borderRadius="2xl"
            boxShadow={useColorModeValue('0 10px 25px -5px rgba(0,0,0,0.08), 0 8px 10px -6px rgba(0,0,0,0.03)', '0 10px 25px -5px rgba(0,0,0,0.5)')}
            overflow="hidden"
            _focusVisible={{ outline: "none" }}
          >
            <PopoverBody p={0}>
              <VStack spacing={0} align="stretch">

                {/* ── Popover header: title + search ── */}
                <Box
                  px={4}
                  pt={4}
                  pb={3}
                  borderBottom="1px solid"
                  borderColor={useColorModeValue('gray.100', 'whiteAlpha.100')}
                  bg={useColorModeValue('gray.50', 'whiteAlpha.50')}
                >
                  <HStack justify="space-between" mb={3}>
                    <Text
                      fontSize="11px"
                      fontWeight="700"
                      color={sectionLabel}
                      textTransform="uppercase"
                      letterSpacing="0.8px"
                    >
                      Switch Company
                    </Text>
                    <Box
                      as="button"
                      w="22px"
                      h="22px"
                      bg={closeBg}
                      border="0.5px solid"
                      borderColor={popoverBorder}
                      borderRadius="6px"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      cursor="pointer"
                      onClick={handleClose}
                      _hover={{ bg: closeHoverBg, color: nameColor }}
                      color={mutedColor}
                    >
                      <Icon as={FiX} boxSize="12px" />
                    </Box>
                  </HStack>

                  <InputGroup size="sm">
                    <InputLeftElement pointerEvents="none" pl={3}>
                      <Icon as={FiSearch} color={mutedColor} boxSize="14px" />
                    </InputLeftElement>
                    <Input
                      ref={searchRef}
                      name="company-search-query"
                      autoComplete="off"
                      spellCheck="false"
                      pl="36px"
                      pr="50px"
                      placeholder="Search by name or email…"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      borderRadius="12px"
                      bg={useColorModeValue('white', 'gray.800')}
                      border="1px solid"
                      borderColor={useColorModeValue('gray.200', 'whiteAlpha.200')}
                      fontSize="13px"
                      color={nameColor}
                      _placeholder={{ color: mutedColor }}
                      _focus={{
                        borderColor: triggerActiveBorder,
                        boxShadow: `0 0 0 1px ${triggerActiveBorder}`,
                        bg: useColorModeValue('white', 'gray.900'),
                      }}
                      transition="all 0.2s"
                    />
                    {/* result count pill */}
                    <Box
                      position="absolute"
                      right={3}
                      top="50%"
                      transform="translateY(-50%)"
                      zIndex={1}
                    >
                      <Text
                        fontSize="11px"
                        fontWeight="700"
                        color={mutedColor}
                        bg={countBg}
                        px="6px"
                        py="2px"
                        borderRadius="5px"
                      >
                        {filteredCompanies.length}
                      </Text>
                    </Box>
                  </InputGroup>
                </Box>

                {/* ── Scrollable company list ── */}
                <Box
                  maxH="280px"
                  overflowY="auto"
                  className="company-list-scroll"
                  px={2}
                  pt={2}
                  pb={3}
                >
                  {filteredCompanies.length > 0 ? (
                    <VStack spacing={0} align="stretch">
                      {filteredCompanies.map((company: any, idx: number) => {
                        const showAllHeader =
                          idx > 0 &&
                          filteredCompanies[idx - 1]._id === selectedCompanyId &&
                          filteredCompanies.length > 1;

                        return (
                          <Box key={company._id}>
                            {idx === 0 && company._id === selectedCompanyId && (
                              <Text
                                fontSize="10px"
                                fontWeight="700"
                                textTransform="uppercase"
                                letterSpacing="0.7px"
                                color={sectionLabel}
                                px={3}
                                pb="4px"
                              >
                                Active
                              </Text>
                            )}
                            {showAllHeader && (
                              <Text
                                fontSize="10px"
                                fontWeight="700"
                                textTransform="uppercase"
                                letterSpacing="0.7px"
                                color={sectionLabel}
                                px={3}
                                pt={2}
                                pb="4px"
                              >
                                All Companies
                              </Text>
                            )}
                            <CompanyRow
                              company={company}
                              isSelected={company._id === selectedCompanyId}
                              onSelect={() => handleSelect(company._id)}
                            />
                          </Box>
                        );
                      })}
                    </VStack>
                  ) : (
                    <VStack py={8} spacing={2}>
                      <Box
                        w="40px"
                        h="40px"
                        bg={emptyIconBg}
                        borderRadius="12px"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                      >
                        <Icon as={FiBriefcase} boxSize={5} color={mutedColor} />
                      </Box>
                      <Text fontSize="13px" color={mutedColor}>
                        No companies found
                      </Text>
                    </VStack>
                  )}
                </Box>

                {/* ── Footer ── */}
                <Divider borderColor={popoverBorder} />
                <HStack px={4} py="10px" bg={footerBg} justify="space-between">
                  <HStack spacing={2}>
                    <Box w="6px" h="6px" bg="green.400" borderRadius="full" />
                    <Text fontSize="11px" color={mutedColor} fontWeight="500">
                      Total:{" "}
                      <Text as="span" fontWeight="700" color={nameColor}>
                        {companies.length}
                      </Text>{" "}
                      {companies.length === 1 ? "company" : "companies"}
                    </Text>
                  </HStack>
                  <Text fontSize="10px" color={mutedColor}>
                    Synced just now
                  </Text>
                </HStack>

              </VStack>
            </PopoverBody>
          </PopoverContent>
        </Popover>
      ) : (
        /* ── Non-superadmin: static display ── */
        <HStack
          spacing={3}
          px={2}
          py="7px"
          pr={3}
          borderRadius="12px"
          bg={triggerBg}
          border="0.5px solid"
          borderColor={staticBorder}
          minW="220px"
        >
          <CompanyAvatar company={selectedCompany} size={34} />
          <VStack spacing={0} align="start" flex={1} minW={0}>
            <Text
              fontSize="10px"
              fontWeight="600"
              color={labelColor}
              textTransform="uppercase"
              letterSpacing="0.7px"
            >
              Current Company
            </Text>
            <Text fontSize="13px" fontWeight="600" color={nameColor} noOfLines={1}>
              {selectedCompany?.company_name || "Current Company"}
            </Text>
          </VStack>
        </HStack>
      )}
    </HStack>
  );
});

export default HeaderCompanySelector;
