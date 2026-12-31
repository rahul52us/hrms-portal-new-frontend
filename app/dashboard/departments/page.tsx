"use client";

import PermissionGate from "@/app/component/common/PermissionGate";
import { PERMISSION_KEYS, hasPermission } from "@/app/config/utils/permissions";
import { departmentStore } from "@/app/store/departmentStore/departmentStore";
import stores from "@/app/store/stores";
import {
  Badge,
  Box,
  Stack,
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { FiBriefcase } from "react-icons/fi";
import DepartmentTable from "./DepartmentTable";
import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { useIsHrAdminMobile } from "@/app/component/superadmin/mobile/useSuperadminMobile";

const DepartmentsPage = observer(() => {
  const t = useWorkspaceV2Tokens();
  const isHrMobile = useIsHrAdminMobile();
  const { auth, companyStore } = stores;

  const role = String(auth.role || auth.user?.role || "").toLowerCase();
  const isSuperadmin = role === "superadmin";
  const canViewDepartments = hasPermission(
    auth.user,
    PERMISSION_KEYS.VIEW_DEPARTMENTS
  );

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

  const totalDepartments =
    departmentStore.activeCompanyId === (companyId || "")
      ? departmentStore.pagination?.total || 0
      : 0;

  return (
    <PermissionGate
      allowed={canViewDepartments}
      title="Departments module is disabled"
      description="This account does not currently have access to departments."
      fallbackHref="/dashboard/profile"
    >
      <Box w="full" minW={0}>
        <Stack spacing={{ base: 0, md: 3.5 }} maxW="1520px" mx="auto">
          {!isHrMobile && (
          <V2PageHeader
            icon={FiBriefcase}
            eyebrow="ORGANIZATION STRUCTURE"
            titlePrefix="Department"
            titleHighlight="Management"
            subtitle={`Structure, teams, and department leadership for ${activeCompany?.company_name || "your company"}.`}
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
                {totalDepartments} {totalDepartments === 1 ? "Department" : "Departments"}
              </Badge>
            }
          />
          )}

          <DepartmentTable
            key={companyId || "no-company"}
            companyId={companyId || undefined}
            companyName={activeCompany?.company_name}
          />
        </Stack>
      </Box>
    </PermissionGate>
  );
});

export default DepartmentsPage;
