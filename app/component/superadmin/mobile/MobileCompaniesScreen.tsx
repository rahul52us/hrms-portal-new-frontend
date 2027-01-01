"use client";

import React, { useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import {
  FiBriefcase,
  FiChevronRight,
  FiGlobe,
  FiLayers,
  FiMail,
  FiPlus,
  FiRefreshCw,
  FiShield,
} from "react-icons/fi";
import DashboardDrawer from "@/app/component/common/Drawer/DashboardDrawer";
import CompanyForm from "@/app/dashboard/admins/component/CompanyForm";
import {
  MobileCard,
  MobileChip,
  MobileEmptyState,
  MobileFab,
  MobileScreen,
  MobileSearchBar,
  useMobileAppTokens,
} from "./MobilePrimitives";

interface MobileCompaniesScreenProps {
  companies: any[];
  loading: boolean;
  creating: boolean;
  totals: {
    companies: number;
    activeCount: number;
    inactiveCount: number;
    admins: number;
    activeAdmins: number;
  };
  isDrawerOpen: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
  onCreateCompany: (values: any) => Promise<void>;
  onOpenCompany: (companyId: string) => void;
  onRefresh?: () => void;
}

const MobileCompaniesScreen: React.FC<MobileCompaniesScreenProps> = ({
  companies,
  loading,
  creating,
  totals,
  isDrawerOpen,
  onOpenDrawer,
  onCloseDrawer,
  onCreateCompany,
  onOpenCompany,
  onRefresh,
}) => {
  const t = useMobileAppTokens();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return companies.filter((c: any) => {
      const isActive = c.is_active !== false;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;
      if (!q) return true;
      return [c.company_name, c.companyCode, c.companyType, c.tenantSlug, c.companyEmail]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [companies, searchQuery, statusFilter]);

  return (
    <MobileScreen pb="calc(146px + env(safe-area-inset-bottom, 0px))">
      <VStack align="stretch" spacing={3.5}>
        {/* Compact 3-Metric Summary Strip */}
        <Box
          bg={t.cardBg}
          borderWidth="1px"
          borderColor={t.border}
          borderRadius="22px"
          p={3.5}
          boxShadow={t.cardShadow}
        >
          <SimpleGrid columns={3} spacing={2}>
            <Box textAlign="center" py={1} borderRightWidth="1px" borderColor={t.divider}>
              <Text fontSize="22px" fontWeight="800" color={t.heading} lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                {totals.companies}
              </Text>
              <Text fontSize="10.5px" fontWeight="700" color={t.muted} mt={1}>
                Total
              </Text>
            </Box>
            <Box textAlign="center" py={1} borderRightWidth="1px" borderColor={t.divider}>
              <Text fontSize="22px" fontWeight="800" color="green.500" lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                {totals.activeCount}
              </Text>
              <Text fontSize="10.5px" fontWeight="700" color={t.muted} mt={1}>
                Active
              </Text>
            </Box>
            <Box textAlign="center" py={1}>
              <Text fontSize="22px" fontWeight="800" color={t.accentSoftText} lineHeight="1" sx={{ fontVariantNumeric: "tabular-nums" }}>
                {totals.admins}
              </Text>
              <Text fontSize="10.5px" fontWeight="700" color={t.muted} mt={1}>
                Admins
              </Text>
            </Box>
          </SimpleGrid>
        </Box>

        {/* Native Search Bar */}
        <MobileSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search name, code, domain..."
          trailing={
            onRefresh ? (
              <IconButton
                aria-label="Refresh companies"
                icon={<FiRefreshCw size={18} />}
                onClick={onRefresh}
                isLoading={loading}
                w="46px"
                h="46px"
                minW="46px"
                borderRadius="16px"
                bg={t.cardBg}
                borderWidth="1px"
                borderColor={t.border}
                boxShadow={t.cardShadow}
                color={t.heading}
                flexShrink={0}
                _active={{ transform: "scale(0.93)" }}
              />
            ) : undefined
          }
        />

        {/* Horizontal Filter Pills */}
        <Flex
          w="full"
          gap={2}
          overflowX="auto"
          pb={0.5}
          pr={1}
          sx={{
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          <MobileChip
            label="All"
            count={totals.companies}
            active={statusFilter === "all"}
            onClick={() => setStatusFilter("all")}
          />
          <MobileChip
            label="Active"
            count={totals.activeCount}
            active={statusFilter === "active"}
            onClick={() => setStatusFilter("active")}
          />
          <MobileChip
            label="Inactive"
            count={totals.inactiveCount}
            active={statusFilter === "inactive"}
            onClick={() => setStatusFilter("inactive")}
          />
        </Flex>

        {/* Tenant Cards List */}
        {loading ? (
          <Flex py={16} direction="column" align="center" gap={3}>
            <Spinner size="lg" thickness="3px" color={t.accent} />
            <Text fontSize="13px" fontWeight="600" color={t.muted}>
              Loading companies...
            </Text>
          </Flex>
        ) : filtered.length === 0 ? (
          <MobileEmptyState
            icon={FiBriefcase}
            title="No companies found"
            description={
              searchQuery || statusFilter !== "all"
                ? "No tenant matches your search or filter. Clear filters to see all companies."
                : "Tap + New Company below to create your first tenant workspace."
            }
            actionLabel={searchQuery || statusFilter !== "all" ? "Clear Filters" : undefined}
            onAction={
              searchQuery || statusFilter !== "all"
                ? () => {
                    setSearchQuery("");
                    setStatusFilter("all");
                  }
                : undefined
            }
          />
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3} w="full">
            {filtered.map((company: any) => {
              const isActive = company.is_active !== false;
              const stripe = company?.primaryThemeColor || t.accent;
              return (
                <MobileCard
                  key={company._id}
                  p={0}
                  onClick={() => onOpenCompany(company._id)}
                  position="relative"
                >
                  <Flex align="stretch">
                    <Box w="5px" bg={stripe} flexShrink={0} />
                    <Box flex="1" p={4} minW={0}>
                      <Flex align="flex-start" justify="space-between" gap={3}>
                        <Flex align="center" gap={3} minW={0} flex="1">
                          <PrivateAvatar
                            size="md"
                            w="44px"
                            h="44px"
                            borderRadius="14px"
                            name={company.company_name}
                            src={company?.logo?.url || undefined}
                            bg={stripe}
                            color="white"
                            fontWeight="800"
                            flexShrink={0}
                          />
                          <Box minW={0} flex="1">
                            <Text fontSize="15px" fontWeight="800" color={t.heading} noOfLines={1} letterSpacing="-0.015em">
                              {company.company_name}
                            </Text>
                            <Flex align="center" gap={1.5} mt={1} flexWrap="wrap">
                              <Badge
                                bg={t.subtleBg}
                                color={t.body}
                                borderRadius="md"
                                px={2}
                                py="1px"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                              >
                                #{company.companyCode || "—"}
                              </Badge>
                              <Badge
                                colorScheme={isActive ? "green" : "gray"}
                                variant="subtle"
                                borderRadius="full"
                                px={2}
                                py="1px"
                                fontSize="10px"
                                fontWeight="800"
                              >
                                {isActive ? "Active" : "Inactive"}
                              </Badge>
                            </Flex>
                          </Box>
                        </Flex>
                        <Flex
                          w="30px"
                          h="30px"
                          borderRadius="full"
                          bg={t.subtleBg}
                          align="center"
                          justify="center"
                          color={t.muted}
                          flexShrink={0}
                        >
                          <Icon as={FiChevronRight} boxSize="17px" />
                        </Flex>
                      </Flex>

                      <VStack align="stretch" spacing={1.5} mt={3} pt={3} borderTopWidth="1px" borderColor={t.divider}>
                        {(company.companyEmail || company.mobileNo) && (
                          <Flex align="center" gap={2} fontSize="12px" color={t.muted}>
                            <Icon as={FiMail} boxSize="13px" flexShrink={0} />
                            <Text noOfLines={1} fontWeight="500">
                              {company.companyEmail || company.mobileNo}
                            </Text>
                          </Flex>
                        )}
                        {(company.tenantUrl || company.customDomain || company.tenantSlug) && (
                          <Flex align="center" gap={2} fontSize="12px" color={t.muted}>
                            <Icon as={FiGlobe} boxSize="13px" flexShrink={0} />
                            <Text noOfLines={1} fontWeight="500">
                              {company.tenantUrl || company.customDomain || company.tenantSlug}
                            </Text>
                          </Flex>
                        )}
                      </VStack>

                      <Flex align="center" gap={2} mt={3}>
                        <Flex
                          align="center"
                          gap={1.5}
                          px={2.5}
                          py={1}
                          borderRadius="full"
                          bg={t.accentSoftBg}
                          color={t.accentSoftText}
                          fontSize="11px"
                          fontWeight="700"
                        >
                          <Icon as={FiShield} boxSize="12px" />
                          <Text>{company.adminCount || 0} Admin{(company.adminCount || 0) === 1 ? "" : "s"}</Text>
                        </Flex>
                        <Flex
                          align="center"
                          gap={1.5}
                          px={2.5}
                          py={1}
                          borderRadius="full"
                          bg={t.subtleBg}
                          color={t.body}
                          fontSize="11px"
                          fontWeight="700"
                        >
                          <Icon as={FiLayers} boxSize="12px" />
                          <Text>{company.departments?.length || 0} Dept{(company.departments?.length || 0) === 1 ? "" : "s"}</Text>
                        </Flex>
                      </Flex>
                    </Box>
                  </Flex>
                </MobileCard>
              );
            })}
          </SimpleGrid>
        )}
      </VStack>

      <MobileFab icon={FiPlus} label="New Company" onClick={onOpenDrawer} />

      <DashboardDrawer
        isOpen={isDrawerOpen}
        onClose={onCloseDrawer}
        titlePrefix="Add"
        titleSuffix="Company"
        subtitle="Create a new tenant workspace"
        badgeLabel="Company"
        footerContent={
          <Flex gap={3} w="100%">
            <Button
              size="md"
              h="46px"
              variant="outline"
              onClick={onCloseDrawer}
              borderRadius="14px"
              fontWeight="700"
              flex={1}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="company-form"
              size="md"
              h="46px"
              backgroundImage={t.accentGradient}
              color="white"
              isLoading={creating}
              borderRadius="14px"
              fontWeight="700"
              flex={1.4}
            >
              Create Company
            </Button>
          </Flex>
        }
      >
        <CompanyForm
          onSubmit={onCreateCompany}
          onClose={onCloseDrawer}
          isLoading={creating}
          simpleCreate
        />
      </DashboardDrawer>
    </MobileScreen>
  );
};

export default MobileCompaniesScreen;
