"use client";

import React, { useState } from "react";
import {
  Badge,
  Box,
  Flex,
  Icon,
  IconButton,
  Skeleton,
  Text,
  VStack,
} from "@chakra-ui/react";
import { PrivateAvatar } from "@/app/component/common/PrivateImage";
import { useRouter } from "next/navigation";
import {
  FiArrowLeft,
  FiDollarSign,
  FiFolder,
  FiLogOut,
  FiMail,
  FiMapPin,
  FiShield,
  FiSliders,
  FiStar,
  FiUser,
  FiUsers,
} from "react-icons/fi";
import { MdOutlineVerified } from "react-icons/md";
import stores from "@/app/store/stores";
import { authentication } from "@/app/config/utils/routes";
import { formatRoleLabel } from "@/app/config/utils/roleAccess";
import { hexToRgba } from "@/app/theme/theme";
import PersonalDetailsForm from "@/app/dashboard/users/components/ProfileTabs/PersonalDetailsForm";
import FamilyContactsForm from "@/app/dashboard/users/components/ProfileTabs/FamilyContactsForm";
import SkillsMappingForm from "@/app/dashboard/users/components/ProfileTabs/SkillsMappingForm";
import StatutoryDetailsForm from "@/app/dashboard/users/components/ProfileTabs/StatutoryDetailsForm";
import DocumentsForm from "@/app/dashboard/users/components/ProfileTabs/DocumentsForm";
import CompensationProfilePanel, { CompensationProfileData } from "@/app/dashboard/user-profile/CompensationProfilePanel";
import {
  MobileListGroup,
  MobileListRow,
  MobileScreen,
  MobileSectionHeader,
  useMobileAppTokens,
} from "./MobilePrimitives";

type SectionKey = "hub" | "personal" | "family" | "skills" | "statutory" | "documents" | "compensation";

interface MobileProfileScreenProps {
  user: any;
  profileData: any;
  loading: boolean;
  saving: boolean;
  onSavePersonal: (payload: any) => void;
  onSaveFamily: (payload: any) => void;
  onSaveSkills: (payload: any) => void;
  onSaveStatutory: (payload: any) => void;
  showCompensation?: boolean;
  compensationData?: CompensationProfileData | null;
  compensationLoading?: boolean;
  compensationError?: string;
}

const SECTION_META: Record<Exclude<SectionKey, "hub">, { title: string; subtitle: string; icon: any }> = {
  personal: { title: "Personal Details", subtitle: "Identity, contact & photo", icon: FiUser },
  family: { title: "Family & Contacts", subtitle: "Emergency & household info", icon: FiUsers },
  skills: { title: "Skills & Expertise", subtitle: "Domain areas & experience", icon: FiStar },
  statutory: { title: "Statutory Details", subtitle: "ID numbers & nationality", icon: FiShield },
  documents: { title: "My Documents", subtitle: "Upload & review records", icon: FiFolder },
  compensation: { title: "Compensation", subtitle: "Salary structure & breakdown", icon: FiDollarSign },
};

const MobileProfileScreen: React.FC<MobileProfileScreenProps> = ({
  user,
  profileData,
  loading,
  saving,
  onSavePersonal,
  onSaveFamily,
  onSaveSkills,
  onSaveStatutory,
  showCompensation = false,
  compensationData = null,
  compensationLoading = false,
  compensationError = "",
}) => {
  const t = useMobileAppTokens();
  const router = useRouter();
  const [section, setSection] = useState<SectionKey>("hub");
  const roleLabel = formatRoleLabel(user?.effectiveRole || user?.role);
  const sectionKeys = (Object.keys(SECTION_META) as Array<Exclude<SectionKey, "hub">>).filter(
    (key) => key !== "compensation" || showCompensation
  );

  if (section !== "hub") {
    const meta = SECTION_META[section];
    return (
      <MobileScreen>
        <VStack align="stretch" spacing={3.5}>
          {/* Sub-screen Back Bar */}
          <Flex align="center" gap={3} px={1}>
            <IconButton
              aria-label="Back to Account"
              icon={<FiArrowLeft size={19} />}
              onClick={() => setSection("hub")}
              w="40px"
              h="40px"
              minW="40px"
              borderRadius="full"
              bg={t.cardBg}
              borderWidth="1px"
              borderColor={t.border}
              color={t.heading}
              _active={{ transform: "scale(0.92)" }}
            />
            <Box minW={0}>
              <Text fontSize="17px" fontWeight="800" color={t.heading} letterSpacing="-0.02em">
                {meta.title}
              </Text>
              <Text fontSize="11.5px" color={t.muted}>
                {meta.subtitle}
              </Text>
            </Box>
          </Flex>

          {section === "personal" && (
            <PersonalDetailsForm user={user} data={profileData} onSave={onSavePersonal} isSaving={saving} />
          )}
          {section === "family" && (
            <FamilyContactsForm data={profileData} onSave={onSaveFamily} isSaving={saving} />
          )}
          {section === "skills" && (
            <SkillsMappingForm data={profileData} onSave={onSaveSkills} isSaving={saving} />
          )}
          {section === "statutory" && (
            <StatutoryDetailsForm data={profileData} onSave={onSaveStatutory} isSaving={saving} />
          )}
          {section === "documents" && user?._id && <DocumentsForm userId={user._id} />}
          {section === "compensation" && showCompensation && (
            <CompensationProfilePanel
              data={compensationData}
              loading={compensationLoading}
              error={compensationError}
            />
          )}
        </VStack>
      </MobileScreen>
    );
  }

  return (
    <MobileScreen>
      <VStack align="stretch" spacing={4}>
        {/* Native Profile Hero Card */}
        <Box
          borderRadius="26px"
          backgroundImage={t.heroGradient}
          p={5}
          color="white"
          textAlign="center"
          position="relative"
          overflow="hidden"
          boxShadow={`0 18px 36px -14px ${hexToRgba(t.accent, 0.45)}`}
        >
          <Flex direction="column" align="center">
            <Box p="3px" borderRadius="full" bg="rgba(255,255,255,0.22)" mb={3}>
              <PrivateAvatar
                size="xl"
                w="74px"
                h="74px"
                name={user?.name || roleLabel}
                src={user?.pic?.url || undefined}
                bg="rgba(255,255,255,0.16)"
                color="white"
                fontWeight="800"
              />
            </Box>
            <Flex align="center" gap={1.5}>
              <Text fontSize="20px" fontWeight="800" letterSpacing="-0.02em">
                {user?.name || roleLabel}
              </Text>
              <Icon as={MdOutlineVerified} color="#60A5FA" boxSize="19px" />
            </Flex>
            <Badge
              mt={1.5}
              bg="rgba(255,255,255,0.18)"
              color="white"
              borderRadius="full"
              px={3}
              py="2px"
              fontSize="10px"
              fontWeight="800"
            >
              {roleLabel}
            </Badge>
            <Flex mt={3} gap={3} flexWrap="wrap" justify="center" fontSize="11.5px" color="whiteAlpha.800">
              {user?.username && (
                <Flex align="center" gap={1.5}>
                  <Icon as={FiMail} boxSize="12px" />
                  <Text>{user.username}</Text>
                </Flex>
              )}
              {user?.city && (
                <Flex align="center" gap={1.5}>
                  <Icon as={FiMapPin} boxSize="12px" />
                  <Text textTransform="capitalize">{user.city}</Text>
                </Flex>
              )}
            </Flex>
          </Flex>
        </Box>

        {/* Account Details Group */}
        <Box>
          <MobileSectionHeader title="Profile Information" />
          {loading ? (
            <VStack spacing={2.5} align="stretch">
              <Skeleton h="64px" borderRadius="18px" />
              <Skeleton h="64px" borderRadius="18px" />
              <Skeleton h="64px" borderRadius="18px" />
            </VStack>
          ) : (
            <MobileListGroup>
              {sectionKeys.map((key) => {
                const item = SECTION_META[key];
                return (
                  <MobileListRow
                    key={key}
                    icon={item.icon}
                    title={item.title}
                    subtitle={item.subtitle}
                    showChevron
                    onClick={() => setSection(key)}
                  />
                );
              })}
            </MobileListGroup>
          )}
        </Box>

        {/* Preferences & Sign Out */}
        <Box>
          <MobileSectionHeader title="Preferences" />
          <MobileListGroup>
            <MobileListRow
              icon={FiSliders}
              title="Theme Studio"
              subtitle="Dark mode & brand accent color"
              showChevron
              onClick={() => router.push("/dashboard/profile")}
            />
            <MobileListRow
              icon={FiLogOut}
              title="Sign Out"
              subtitle="Log out from this device"
              danger
              onClick={() => {
                stores.auth.doLogout();
                router.push(authentication.login);
              }}
            />
          </MobileListGroup>
        </Box>
      </VStack>
    </MobileScreen>
  );
};

export default MobileProfileScreen;
