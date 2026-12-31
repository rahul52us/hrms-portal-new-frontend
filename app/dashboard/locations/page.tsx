"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import { PERMISSION_KEYS, hasPermission } from "@/app/config/utils/permissions";
import stores from "@/app/store/stores";
import {
  Badge,
  Box,
  Stack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { FiMapPin } from "react-icons/fi";
import LocationTable from "./LocationTable";
import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

const LocationsPage = observer(() => {
  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const { auth, companyStore, locationStore } = stores;

  const role = String(auth.role || auth.user?.role || "").toLowerCase();
  const isSuperadmin = role === "superadmin";
  const canViewLocations = hasPermission(auth.user, PERMISSION_KEYS.VIEW_LOCATIONS);

  useEffect(() => {
    if (isSuperadmin) {
      companyStore.getManagedCompanies().catch(() => undefined);
      return;
    }

    companyStore.initializeCompanyContext();
  }, [companyStore, isSuperadmin]);

  const companyId = companyStore.getActiveCompanyId();
  const companies = companyStore.companies.data || [];
  const activeCompany =
    companies.find((company: any) => company._id === companyId) ||
    auth.user?.companyDetails ||
    null;
  const totalLocations =
    locationStore.activeCompanyId === (companyId || "")
      ? locationStore.pagination?.total || 0
      : 0;

  return (
    <PermissionGate
      allowed={canViewLocations}
      title="Locations module is disabled"
      description="This account does not currently have access to office locations."
      fallbackHref="/dashboard/profile"
    >
      <Box w="full" minW={0}>
        <Stack spacing={{ base: 0, md: 3.5 }} maxW="1520px" mx="auto">
          {!isHrMobile && (
          <V2PageHeader
            icon={FiMapPin}
            eyebrow="WORKPLACE SITES"
            titlePrefix="Office"
            titleHighlight="Locations"
            subtitle={`Manage office addresses, site codes, and attendance coordinates for ${activeCompany?.company_name || "your company"}.`}
            actions={
              <Badge
                px={3}
                py={1}
                borderRadius="full"
                bg={t.subtleSurfaceBg}
                borderWidth="1px"
                borderColor={t.borderColor}
                color={t.accentHex}
                fontSize="xs"
                fontWeight="700"
              >
                {totalLocations} {totalLocations === 1 ? "Location" : "Locations"}
              </Badge>
            }
          />
          )}

          <LocationTable
            key={companyId || "no-company"}
            companyId={companyId || undefined}
            companyName={activeCompany?.company_name}
          />
        </Stack>
      </Box>
    </PermissionGate>
  );
});

export default LocationsPage;
