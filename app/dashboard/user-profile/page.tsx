"use client";

import axios from "axios";
import {
  Badge,
  Box,
  Divider,
  Flex,
  Heading,
  HStack,
  Icon,
  Skeleton,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  VStack,
  useBreakpointValue,
  useColorModeValue,
  useToast,
  SimpleGrid,
} from "@chakra-ui/react";
import { PrivateAvatar as Avatar } from "@/app/component/common/PrivateImage";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { FiDollarSign, FiFolder, FiShield, FiStar, FiUser, FiUsers, FiMail, FiMapPin } from "react-icons/fi";
import { MdOutlineVerified } from "react-icons/md";
import stores from "@/app/store/stores";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { formatRoleLabel } from "@/app/config/utils/roleAccess";
import { readFileAsBase64 } from "@/app/config/utils/utils";

import PersonalDetailsForm from "../users/components/ProfileTabs/PersonalDetailsForm";
import FamilyContactsForm from "../users/components/ProfileTabs/FamilyContactsForm";
import SkillsMappingForm from "../users/components/ProfileTabs/SkillsMappingForm";
import StatutoryDetailsForm from "../users/components/ProfileTabs/StatutoryDetailsForm";
import DocumentsForm from "../users/components/ProfileTabs/DocumentsForm";
import CompensationProfilePanel, { CompensationProfileData } from "./CompensationProfilePanel";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import MobileProfileScreen from "@/app/component/superadmin/mobile/MobileProfileScreen";
import { useIsNativeMobileApp } from "@/app/component/superadmin/mobile/useSuperadminMobile";

const ProfilePage: React.FC = observer(() => {
  const { userStore, auth } = stores;
  const user = auth.user;
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState<any>({});
  const [compensationData, setCompensationData] = useState<CompensationProfileData | null>(null);
  const [compensationLoading, setCompensationLoading] = useState(false);
  const [compensationError, setCompensationError] = useState("");


  const showCompensation = String(user?.role || "").trim().toLowerCase() !== "superadmin";
  const isMobileApp = useIsNativeMobileApp();
  const t = useWorkspaceV2Tokens();

  useEffect(() => {
    if (user?._id) {
      loadProfileDetails();
      if (showCompensation) {
        loadCompensationProfile();
      }
    }
  }, [user?._id, showCompensation]);

  const loadCompensationProfile = async () => {
    setCompensationLoading(true);
    setCompensationError("");
    try {
      const response = await axios.get("/payroll/compensation/me");
      setCompensationData(response.data?.data || null);
    } catch (error: any) {
      setCompensationData(null);
      setCompensationError(getApiErrorMessage(error));
    } finally {
      setCompensationLoading(false);
    }
  };

  const loadProfileDetails = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const res = await userStore.getMyProfileDetails();
      setProfileData(res?.data || {});
    } catch (error: any) {
      toast({
        title: "Failed to load profile",
        description: getApiErrorMessage(error),
        status: "error",
      });
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  const handleSavePersonalDetails = async (payload: any) => {
    if (!user?._id) return;
    setSaving(true);
    try {
      const finalPayload = { ...payload };
      if (payload.pic?.isDeleted) {
        finalPayload.pic = { isDeleted: 1, isAdd: 0 };
      }
      if (payload.pic?.file instanceof File) {
        const buffer = await readFileAsBase64(payload.pic.file);
        finalPayload.pic = {
          buffer,
          filename: payload.pic.file.name,
          type: payload.pic.file.type,
          isAdd: 1,
          isDeleted: payload.pic?.isDeleted || 0,
        };
      } else if (!payload.pic?.isDeleted) {
        delete finalPayload.pic;
      }

      await userStore.updateMyPersonalDetails(finalPayload);

      // Refresh local user to update navbar avatar/name
      await auth.fetchUser();
      toast({ title: "Personal details updated", status: "success" });
      loadProfileDetails(false);
    } catch (error: any) {
      toast({ title: "Failed to update", description: getApiErrorMessage(error), status: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFamilyContacts = async (payload: any) => {
    setSaving(true);
    try {
      await userStore.updateMyFamilyContacts(payload);
      toast({ title: "Family & Contacts updated", status: "success" });
      loadProfileDetails(false);
    } catch (error: any) {
      toast({ title: "Failed to update", description: getApiErrorMessage(error), status: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSkills = async (payload: any) => {
    setSaving(true);
    try {
      await userStore.updateMySkills(payload);
      toast({ title: "Skills mapping updated", status: "success" });
      loadProfileDetails(false);
    } catch (error: any) {
      toast({ title: "Failed to update", description: getApiErrorMessage(error), status: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStatutory = async (payload: any) => {
    setSaving(true);
    try {
      await userStore.updateMyStatutoryDetails(payload);
      toast({ title: "Statutory details updated", status: "success" });
      loadProfileDetails(false);
    } catch (error: any) {
      toast({ title: "Failed to update", description: getApiErrorMessage(error), status: "error" });
    } finally {
      setSaving(false);
    }
  };

  const cardBg = t.surfaceBg;
  const cardBorder = t.borderColor;
  const muted = t.mutedColor;
  const tabBaseBg = t.subtleSurfaceBg;
  const tabHoverBg = t.hoverSurfaceBg;
  const tabOrientation = useBreakpointValue<"horizontal" | "vertical">({ base: "horizontal", lg: "vertical" }) ?? "vertical";
  const tabInactiveBg = useBreakpointValue({ base: tabBaseBg, lg: "transparent" }) ?? "transparent";

  const avatarUrl = user?.pic?.url || "";
  const fullName = user?.name || "User";
  const roleLabel = user?.role ? formatRoleLabel(user.role) : "Employee";
  const designation = user?.designation || "";

  if (isMobileApp) {
    return (
      <MobileProfileScreen
        user={user}
        profileData={profileData}
        loading={loading}
        saving={saving}
        onSavePersonal={handleSavePersonalDetails}
        onSaveFamily={handleSaveFamilyContacts}
        onSaveSkills={handleSaveSkills}
        onSaveStatutory={handleSaveStatutory}
        showCompensation={showCompensation}
        compensationData={compensationData}
        compensationLoading={compensationLoading}
        compensationError={compensationError}
      />
    );
  }

  return (
    <Box w="full" maxW="1520px" mx="auto" minW={0}>
      <VStack align="stretch" spacing={{ base: 3, md: 3.5 }}>

        {/* Profile Header */}
        <Flex
          position="relative"
          overflow="hidden"
          direction={{ base: "column", md: "row" }}
          align="center"
          textAlign={{ base: "center", md: "left" }}
          justify="space-between"
          bg={cardBg}
          backgroundImage={t.heroMeshBg}
          p={{ base: 4, md: 5 }}
          borderRadius="18px"
          borderWidth="1px"
          borderColor={cardBorder}
          boxShadow={t.cardShadow}
          gap={4}
        >
          <Flex direction={{ base: "column", md: "row" }} align="center" gap={{ base: 3.5, md: 5 }} w="full" minW={0}>
            <Avatar
              size="lg"
              name={fullName}
              src={avatarUrl}
              boxShadow="md"
              flexShrink={0}
            />
            <VStack align={{ base: "center", md: "start" }} spacing={1} flex="1" minW={0}>
              <Flex direction={{ base: "column", sm: "row" }} align="center" gap={2} flexWrap="wrap">
                <HStack>
                  <Heading as="h1" fontSize={{ base: "lg", md: "xl" }} fontWeight="800" color={t.headingColor}>
                    {fullName}
                  </Heading>
                  <Icon as={MdOutlineVerified} color="blue.400" boxSize={5} />
                </HStack>
                <Badge
                  bg={t.pillBg}
                  color={t.pillColor}
                  px={3}
                  py={0.5}
                  borderRadius="full"
                  fontSize="xs"
                  fontWeight="700"
                >
                  {roleLabel}
                </Badge>
              </Flex>
              {designation && designation.toLowerCase() !== roleLabel.toLowerCase() ? (
                <Text color={muted} fontSize="sm" fontWeight="500">{designation}</Text>
              ) : null}

              <Flex
                direction="row"
                wrap="wrap"
                justify={{ base: "center", md: "flex-start" }}
                gap={{ base: 3, md: 4 }}
                mt={1}
                color={muted}
                fontSize="xs"
              >
                {user?.username && <HStack minW={0}><Icon as={FiMail} flexShrink={0} /> <Text isTruncated>{user.username}</Text></HStack>}
                {user?.city && <HStack minW={0}><Icon as={FiMapPin} flexShrink={0} /> <Text textTransform="capitalize">{user.city}</Text></HStack>}
              </Flex>
            </VStack>
          </Flex>
        </Flex>

        {loading ? (
          <Flex direction={{ base: "column", lg: "row" }} w="full" gap={6} align="stretch">
            {/* Sidebar Skeleton */}
            <Box
              w={{ base: "full", lg: "260px" }}
              bg={cardBg} borderRadius="2xl" borderWidth="1px" borderColor={cardBorder}
              p={{ base: 2.5, lg: 4 }} flexShrink={0}
            >
              <Skeleton height="12px" width="100px" mb={6} ml={2} />
              <VStack spacing={2} align="stretch">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} height="44px" borderRadius="xl" startColor="gray.100" endColor="gray.200" _dark={{ startColor: "whiteAlpha.50", endColor: "whiteAlpha.200" }} />
                ))}
              </VStack>
            </Box>

            {/* Content Skeleton */}
            <Box flex="1" w="full" bg={cardBg} borderRadius="lg" borderWidth="1px" borderColor={cardBorder} p={{ base: 4, md: 6 }}>
              <HStack spacing={4} mb={8}>
                <Skeleton height="50px" width="50px" borderRadius="lg" />
                <VStack align="start" spacing={2} flex="1">
                  <Skeleton height="24px" width="250px" />
                  <Skeleton height="14px" width="180px" />
                </VStack>
              </HStack>
              <VStack spacing={6} align="stretch">
                <Skeleton height="120px" borderRadius="2xl" />
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
                  <Skeleton height="70px" borderRadius="xl" />
                  <Skeleton height="70px" borderRadius="xl" />
                  <Skeleton height="70px" borderRadius="xl" />
                  <Skeleton height="70px" borderRadius="xl" />
                </SimpleGrid>
              </VStack>
            </Box>
          </Flex>
        ) : (
          <Tabs orientation={tabOrientation} variant="unstyled" isLazy w="full">
            <Flex direction={{ base: "column", lg: "row" }} w="full" gap={{ base: 3.5, lg: 4 }} align="flex-start">

              {/* Left Sidebar / Top Pill Nav - Sticky on Desktop, Horizontally Scrollable Pills on Tablet/Mobile */}
              <Box
                w={{ base: "full", lg: "250px" }}
                bg={cardBg}
                borderRadius="18px"
                borderWidth="1px"
                borderColor={cardBorder}
                boxShadow={t.cardShadow}
                p={{ base: 2, lg: 3.5 }}
                flexShrink={0}
                alignSelf={{ base: "stretch", lg: "flex-start" }}
                position={{ lg: "sticky" }}
                top={{ lg: "78px" }}
              >
                <Text display={{ base: "none", lg: "block" }} fontSize="10px" fontWeight="800" color={muted} textTransform="uppercase" letterSpacing="0.08em" mb={3} px={2}>
                  Profile Settings
                </Text>

                <TabList
                  display="flex"
                  flexDirection={{ base: "row", lg: "column" }}
                  flexWrap="nowrap"
                  overflowX={{ base: "auto", lg: "visible" }}
                  gap={1.5}
                  sx={{ "&::-webkit-scrollbar": { display: "none" }, scrollbarWidth: "none" }}
                >
                  {[
                    { name: "Personal Details", icon: <FiUser size={16} /> },
                    { name: "Family & Contacts", icon: <FiUsers size={16} /> },
                    { name: "Skills & Expertise", icon: <FiStar size={16} /> },
                    { name: "Statutory Details", icon: <FiShield size={16} /> },
                    { name: "My Documents", icon: <FiFolder size={16} /> },
                    ...(showCompensation ? [{ name: "Compensation", icon: <FiDollarSign size={16} /> }] : [])
                  ].map((tab) => (
                    <Tab
                      key={tab.name}
                      justifyContent={{ base: "center", lg: "flex-start" }}
                      px={{ base: 3.5, lg: 3.5 }}
                      py={{ base: 2, lg: 2.5 }}
                      borderRadius="xl"
                      whiteSpace="nowrap"
                      flexShrink={0}
                      bg={tabInactiveBg}
                      color={t.bodyColor}
                      fontSize={{ base: "xs", md: "sm" }}
                      fontWeight="600"
                      transition="all 0.2s"
                      _hover={{
                        bg: tabHoverBg,
                      }}
                      sx={{
                        "&[aria-selected='true']": {
                          bg: t.pillBg,
                          color: t.pillColor,
                          fontWeight: "700",
                        },
                      }}
                    >
                      <HStack spacing={2.5}>
                        {tab.icon}
                        <Text>{tab.name}</Text>
                      </HStack>
                    </Tab>
                  ))}
                </TabList>
              </Box>

              {/* Right Side - Tab Content */}
              <Box flex="1" w="full" minW={0}>
                  <TabPanels>
                    <TabPanel px={0} pt={0}>
                      <PersonalDetailsForm
                        user={user}
                        data={profileData}
                        onSave={handleSavePersonalDetails}
                        isSaving={saving}
                      />
                    </TabPanel>
                    <TabPanel px={0} pt={0}>
                      <FamilyContactsForm
                        data={profileData}
                        onSave={handleSaveFamilyContacts}
                        isSaving={saving}
                      />
                    </TabPanel>
                    <TabPanel px={0} pt={0}>
                      <SkillsMappingForm
                        data={profileData}
                        onSave={handleSaveSkills}
                        isSaving={saving}
                      />
                    </TabPanel>
                    <TabPanel px={0} pt={0}>
                      <StatutoryDetailsForm
                        data={profileData}
                        onSave={handleSaveStatutory}
                        isSaving={saving}
                      />
                    </TabPanel>
                    <TabPanel px={0} pt={0}>
                      {user?._id ? <DocumentsForm userId={user._id} /> : <Text>Loading...</Text>}
                    </TabPanel>
                    {showCompensation ? (
                      <TabPanel px={0} pt={0}>
                        <CompensationProfilePanel
                          data={compensationData}
                          loading={compensationLoading}
                          error={compensationError}
                        />
                      </TabPanel>
                    ) : null}
                  </TabPanels>
                </Box>

              </Flex>
            </Tabs>
        )}
      </VStack>
    </Box>
  );
});

export default ProfilePage;
