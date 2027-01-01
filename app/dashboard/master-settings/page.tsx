"use client";

import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Flex,
  HStack,
  Heading,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  Spinner,
  SimpleGrid,
  Text,
  VStack,
  useColorModeValue,
  useToast,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  Select,
  TabPanel,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Skeleton
} from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState, useRef } from "react";
import { FiDatabase, FiPlus, FiCheckCircle, FiTrash2, FiSettings, FiAlertCircle, FiEdit3, FiInbox, FiX, FiChevronDown } from "react-icons/fi";
import { getApiErrorMessage } from "../../config/utils/apiError";
import stores from "../../store/stores";
import { useWorkspaceV2Tokens, V2PageHeader, V2StatCard } from "../../component/common/WorkspaceV2Primitives";
import { HrMobileKpiStrip } from "../../component/hradmin/mobile/HrModuleMobilePrimitives";
import { useIsHrAdminMobile } from "../../component/superadmin/mobile/useSuperadminMobile";
import ConfirmationModal from "../../component/common/ConfirmationModal/ConfirmationModal";

const SectionCard = ({ title, icon, children, color }: any) => {
  const bg = useColorModeValue("white", "gray.800");

  const colorMap: any = {
    blue: { icon: "blue.500", text: "blue.600", bg: "blue.50" },
    green: { icon: "green.500", text: "green.600", bg: "green.50" },
    purple: { icon: "purple.500", text: "purple.600", bg: "purple.50" },
    orange: { icon: "orange.500", text: "orange.600", bg: "orange.50" },
    pink: { icon: "pink.500", text: "pink.600", bg: "pink.50" },
  };

  const theme = colorMap[color] || colorMap.blue;

  return (
    <Box
      p={5}
      borderRadius="2xl"
      bg={bg}
      boxShadow="sm"
      borderWidth="1px"
      borderColor={useColorModeValue("gray.200", "gray.700")}
      w="100%"
    >
      <HStack align="center" mb={4} spacing={3}>
        <Box p={2} borderRadius="md" bg={theme.bg}>
          <Icon as={icon} color={theme.icon} />
        </Box>
        <Text fontSize="lg" fontWeight="bold" color={theme.text}>
          {title}
        </Text>
      </HStack>
      {children}
    </Box>
  );
};

const MasterSettingsPage = observer(() => {
  const toast = useToast();
  const t = useWorkspaceV2Tokens();
  const isMobileApp = useIsHrAdminMobile();
  const { auth, companyStore } = stores;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [masterData, setMasterData] = useState<any>({
    documentTypes: [],
    employmentTypes: [],
    coreDomains: [],
    skills: [],
    tdsSections: [],
    domainSkills: []
  });

  const [selectedDomain, setSelectedDomain] = useState<string>("");

  const [newItems, setNewItems] = useState({
    documentTypes: "",
    employmentTypes: "",
    coreDomains: "",
    skills: "",
    tdsSections: ""
  });

  const [itemToDelete, setItemToDelete] = useState<{ category: string, item: string } | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const canAccess = ["superadmin", "admin", "hradmin"].includes(auth.user?.role?.toLowerCase());

  useEffect(() => {
    if (canAccess) {
      loadMasterData();
    }
  }, [canAccess]);

  const loadMasterData = async () => {
    setLoading(true);
    try {
      const companyId = companyStore.getActiveCompanyId();
      if (!companyId) return;

      const response = await companyStore.getMasterData({ company: companyId });
      if (response?.data?.data) {
        const masterData = response.data.data;
        setMasterData({
          documentTypes: masterData.documentTypes || [],
          employmentTypes: masterData.employmentTypes || [],
          coreDomains: masterData.coreDomains || [],
          skills: masterData.skills || [],
          tdsSections: masterData.tdsSections || [],
          domainSkills: masterData.domainSkills || [],
        });
      }
    } catch (err: any) {
      toast({
        title: "Error loading master data",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const updateCategoryAPI = async (category: string, newItemsArray: string[]) => {
    try {
      const companyId = companyStore.getActiveCompanyId();
      await companyStore.updateMasterCategory({
        company: companyId,
        category,
        items: newItemsArray
      });
      toast({
        title: "Saved",
        description: `${category} updated successfully.`,
        status: "success",
        duration: 2000,
        isClosable: true,
      });
    } catch (err: any) {
      toast({
        title: "Failed to save",
        description: getApiErrorMessage(err),
        status: "error",
        duration: 5000,
        isClosable: true,
      });
      // Rollback could be implemented here by re-fetching
    }
  };

  const handleAddItem = async (category: string) => {
    const val = (newItems as any)[category].trim();
    if (!val) return;

    if (masterData[category].includes(val)) {
      toast({ title: "Item already exists", status: "warning", duration: 2000 });
      return;
    }

    const updatedArray = [...masterData[category], val];

    setMasterData((prev: any) => ({
      ...prev,
      [category]: updatedArray
    }));

    setNewItems((prev: any) => ({ ...prev, [category]: "" }));
    await updateCategoryAPI(category, updatedArray);
  };

  const handleRemoveItem = async (category: string, itemToRemove: string) => {
    const updatedArray = masterData[category].filter((item: string) => item !== itemToRemove);
    setMasterData((prev: any) => ({
      ...prev,
      [category]: updatedArray
    }));
    await updateCategoryAPI(category, updatedArray);

    if (category === "coreDomains") {
      let updatedDomainSkills = [...(masterData.domainSkills || [])];
      const domainIndex = updatedDomainSkills.findIndex(ds => ds.domain === itemToRemove);
      if (domainIndex >= 0) {
        updatedDomainSkills = updatedDomainSkills.filter(ds => ds.domain !== itemToRemove);
        setMasterData((prev: any) => ({ ...prev, domainSkills: updatedDomainSkills }));
        await updateCategoryAPI("domainSkills", updatedDomainSkills);
        
        if (selectedDomain === itemToRemove) {
          setSelectedDomain("");
        }
      }
    }
  };

  const confirmDelete = async () => {
    if (itemToDelete) {
      setSaving(true);
      try {
        if (itemToDelete.category === "domainSkills") {
           await handleRemoveDomainSkill(itemToDelete.item);
        } else {
           await handleRemoveItem(itemToDelete.category, itemToDelete.item);
        }
      } finally {
        setSaving(false);
        setItemToDelete(null);
      }
    }
  };

  if (!canAccess) {
    return (
      <Box w="full" minW={0}>
        <Alert status="error" borderRadius="14px">
          <AlertIcon />
          You do not have access to master settings.
        </Alert>
      </Box>
    );
  }

  const muted = t.mutedColor;
  const cardBg = t.surfaceBg;
  const borderColor = t.borderColor;

  if (loading) {
    return (
      <Box w="full" minW={0}>
        <VStack align="stretch" spacing={3} maxW="1520px" mx="auto">
          <Skeleton height="84px" borderRadius="18px" />
          <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} height="92px" borderRadius="16px" />)}
          </SimpleGrid>
          <Skeleton height="44px" width={{ base: "full", md: "420px" }} borderRadius="16px" />
          <Box bg={cardBg} p={5} borderRadius="18px" borderWidth="1px" borderColor={borderColor}>
            <VStack align="stretch" spacing={6}>
              <HStack w={{ base: "100%", lg: "60%" }} spacing={3}>
                <Skeleton height="36px" width="full" borderRadius="full" />
                <Skeleton height="36px" width="120px" borderRadius="full" />
              </HStack>
              <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={3}>
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} height="52px" borderRadius="14px" />
                ))}
              </SimpleGrid>
            </VStack>
          </Box>
        </VStack>
      </Box>
    );
  }

  const renderTabContent = (category: string, title: string, placeholder: string) => (
    <VStack align="stretch" spacing={6}>
      <Flex gap={2.5} w={{ base: "100%", lg: "60%" }} align="center" flexWrap="nowrap">
        <InputGroup size="sm" flex={1} minW={0}>
          <InputLeftElement pointerEvents="none" h="36px" color={muted}>
            <Icon as={FiEdit3} />
          </InputLeftElement>
          <Input
            h="36px"
            borderRadius="full"
            bg={t.subtleSurfaceBg}
            borderWidth="1px"
            borderColor={borderColor}
            _focus={{ borderColor: t.accentHex }}
            placeholder={placeholder}
            value={(newItems as any)[category]}
            onChange={(e) => setNewItems(prev => ({ ...prev, [category]: e.target.value }))}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleAddItem(category);
              }
            }}
          />
        </InputGroup>
        <Button
          size="sm"
          h="36px"
          borderRadius="full"
          bg={t.accentHex}
          color="white"
          leftIcon={<FiPlus />}
          onClick={() => handleAddItem(category)}
          minW={{ base: "88px", sm: "112px" }}
          px={{ base: 4, sm: 5 }}
          flexShrink={0}
          _hover={{ opacity: 0.92 }}
        >
          Add
        </Button>
      </Flex>

      <Box minH="220px">
        {masterData[category]?.length === 0 ? (
          <Flex direction="column" justify="center" align="center" h="190px" bg={t.subtleSurfaceBg} borderRadius="16px" border="1px dashed" borderColor={borderColor}>
            <Icon as={FiInbox} boxSize={9} color={muted} mb={2.5} />
            <Text color={t.headingColor} fontWeight="700" fontSize="sm">No {title.toLowerCase()} configured yet.</Text>
            <Text color={muted} fontSize="xs">Type above and click Add to create your first item.</Text>
          </Flex>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={3}>
            {masterData[category].map((item: string, index: number) => (
              <Flex
                key={index}
                align="center"
                justify="space-between"
                bg={t.subtleSurfaceBg}
                p={3}
                px={4}
                borderRadius="14px"
                borderWidth="1px"
                borderColor={borderColor}
                borderLeftWidth="4px"
                borderLeftColor={t.accentHex}
                _hover={{ bg: t.hoverSurfaceBg, borderColor: t.accentHex }}
                transition="all 0.15s"
              >
                <HStack spacing={2.5} minW={0}>
                  <Icon as={FiCheckCircle} color={t.accentHex} boxSize={4} flexShrink={0} />
                  <Text fontWeight="700" fontSize="sm" color={t.headingColor} wordBreak="break-word">
                    {item}
                  </Text>
                </HStack>
                <IconButton
                  aria-label="Delete item"
                  icon={<FiTrash2 />}
                  size="xs"
                  colorScheme="red"
                  variant="ghost"
                  onClick={() => setItemToDelete({ category, item })}
                  borderRadius="full"
                  flexShrink={0}
                />
              </Flex>
            ))}
          </SimpleGrid>
        )}
      </Box>
    </VStack>
  );

  const handleAddDomainSkill = async () => {
    const val = (newItems as any).skills?.trim();
    if (!val || !selectedDomain) return;

    let updatedDomainSkills = [...(masterData.domainSkills || [])];
    const domainIndex = updatedDomainSkills.findIndex(ds => ds.domain === selectedDomain);
    
    if (domainIndex >= 0) {
      if (updatedDomainSkills[domainIndex].skills.includes(val)) {
        toast({ title: "Skill already exists for this domain", status: "warning", duration: 2000 });
        return;
      }
      updatedDomainSkills[domainIndex].skills = [...updatedDomainSkills[domainIndex].skills, val];
    } else {
      updatedDomainSkills.push({ domain: selectedDomain, skills: [val] });
    }

    setMasterData((prev: any) => ({ ...prev, domainSkills: updatedDomainSkills }));
    setNewItems((prev: any) => ({ ...prev, skills: "" }));
    await updateCategoryAPI("domainSkills", updatedDomainSkills);
  };

  const handleRemoveDomainSkill = async (itemToRemove: string) => {
    let updatedDomainSkills = [...(masterData.domainSkills || [])];
    const domainIndex = updatedDomainSkills.findIndex(ds => ds.domain === selectedDomain);
    if (domainIndex >= 0) {
      updatedDomainSkills[domainIndex].skills = updatedDomainSkills[domainIndex].skills.filter((s: string) => s !== itemToRemove);
      setMasterData((prev: any) => ({ ...prev, domainSkills: updatedDomainSkills }));
      await updateCategoryAPI("domainSkills", updatedDomainSkills);
    }
  };



  const renderDomainSkillsTab = () => {
    const currentDomainSkills = (masterData.domainSkills || []).find((ds: any) => ds.domain === selectedDomain)?.skills || [];

    return (
      <VStack align="stretch" spacing={5}>
        <Box>
          <Text fontWeight="800" fontSize="sm" mb={2.5} color={t.headingColor}>
            Core Domain Linkage
          </Text>
          <Menu>
            <MenuButton
              as={Button}
              rightIcon={<FiChevronDown />}
              size="sm"
              h="38px"
              w={{ base: "100%", lg: "40%" }}
              textAlign="left"
              bg={t.subtleSurfaceBg}
              borderWidth="1px"
              borderColor={borderColor}
              borderRadius="full"
              fontWeight="600"
              color={selectedDomain ? t.headingColor : muted}
              _hover={{ borderColor: t.accentHex }}
              _active={{ bg: t.hoverSurfaceBg }}
            >
              {selectedDomain || "Select a Core Domain..."}
            </MenuButton>
            <MenuList
              borderRadius="14px"
              boxShadow="xl"
              border="1px solid"
              borderColor={borderColor}
              bg={cardBg}
              p={1.5}
            >
              {(masterData.coreDomains || []).map((domain: string) => (
                <MenuItem
                  key={domain}
                  onClick={() => setSelectedDomain(domain)}
                  borderRadius="10px"
                  _hover={{ bg: t.hoverSurfaceBg, color: t.pillColor }}
                  _focus={{ bg: t.hoverSurfaceBg, color: t.pillColor }}
                  fontWeight={selectedDomain === domain ? "700" : "500"}
                  color={selectedDomain === domain ? t.pillColor : "inherit"}
                >
                  {domain}
                </MenuItem>
              ))}
            </MenuList>
          </Menu>
        </Box>

        {selectedDomain && (
          <VStack align="stretch" spacing={6}>
            <Flex gap={2.5} w={{ base: "100%", lg: "60%" }} align="center" flexWrap="nowrap">
              <InputGroup size="sm" flex={1} minW={0}>
                <InputLeftElement pointerEvents="none" h="36px" color={muted}>
                  <Icon as={FiEdit3} />
                </InputLeftElement>
                <Input
                  h="36px"
                  borderRadius="full"
                  bg={t.subtleSurfaceBg}
                  borderColor={borderColor}
                  placeholder="e.g., React JS, Node.js"
                  value={(newItems as any).skills}
                  onChange={(e) => setNewItems(prev => ({ ...prev, skills: e.target.value }))}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') handleAddDomainSkill();
                  }}
                />
              </InputGroup>
              <Button
                size="sm"
                h="36px"
                borderRadius="full"
                bg={t.accentHex}
                color="white"
                leftIcon={<FiPlus />}
                onClick={handleAddDomainSkill}
                minW={{ base: "96px", sm: "112px" }}
                px={{ base: 3.5, sm: 5 }}
                flexShrink={0}
                _hover={{ opacity: 0.92 }}
              >
                Add Skill
              </Button>
            </Flex>

            <Box minH="220px">
              {currentDomainSkills.length === 0 ? (
                <Flex direction="column" justify="center" align="center" h="190px" bg={t.subtleSurfaceBg} borderRadius="16px" border="1px dashed" borderColor={borderColor}>
                  <Text color={muted} fontWeight="600" fontSize="sm">No skills added for {selectedDomain} yet.</Text>
                </Flex>
              ) : (
                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={3}>
                  {currentDomainSkills.map((item: string, index: number) => (
                    <Flex
                      key={index}
                      align="center"
                      justify="space-between"
                      bg={t.subtleSurfaceBg}
                      p={3}
                      px={4}
                      borderRadius="14px"
                      borderWidth="1px"
                      borderColor={borderColor}
                      borderLeftWidth="4px"
                      borderLeftColor={t.accentHex}
                    >
                      <HStack spacing={2.5} minW={0}>
                        <Icon as={FiCheckCircle} color={t.accentHex} boxSize={4} flexShrink={0} />
                        <Text fontWeight="700" fontSize="sm" color={t.headingColor} wordBreak="break-word">{item}</Text>
                      </HStack>
                      <IconButton
                        aria-label="Delete item"
                        icon={<FiTrash2 />}
                        size="xs"
                        colorScheme="red"
                        variant="ghost"
                        onClick={() => setItemToDelete({ category: "domainSkills", item })}
                        borderRadius="full"
                        flexShrink={0}
                      />
                    </Flex>
                  ))}
                </SimpleGrid>
              )}
            </Box>
          </VStack>
        )}
      </VStack>
    );
  };

  const tabStyle = {
    borderRadius: "12px",
    fontSize: "xs",
    fontWeight: "600",
    px: { base: 3, md: 3.5 },
    py: 2,
    whiteSpace: "nowrap" as const,
    flexShrink: 0,
    color: muted,
    _selected: {
      bg: t.pillBg,
      color: t.pillColor,
      fontWeight: "700",
      boxShadow: "xs",
    },
  };

  return (
    <Box w="full" minW={0} maxW="100%" overflowX="hidden">
      <VStack align="stretch" spacing={{ base: 3, md: 3.5 }} w="full" minW={0} maxW="1520px" mx="auto">
        <V2PageHeader
          icon={FiDatabase}
          eyebrow="CONFIGURATION MASTER"
          titlePrefix="Master"
          titleHighlight="Settings"
          subtitle="Manage dropdown options for employee profiles, documents, domains, skills, and TDS sections across the company."
        />

        {isMobileApp ? (
          <HrMobileKpiStrip
            items={[
              { label: "Docs", value: (masterData.documentTypes || []).length },
              { label: "Domains", value: (masterData.coreDomains || []).length, color: "purple.500" },
              { label: "Types", value: (masterData.employmentTypes || []).length, color: "teal.500" },
              { label: "TDS", value: (masterData.tdsSections || []).length, color: "orange.500" },
            ]}
          />
        ) : (
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 2.5, md: 3.5 }}>
          <V2StatCard label="Document Types" value={(masterData.documentTypes || []).length} detail="Configured labels" icon={FiDatabase} accent="blue" />
          <V2StatCard label="Core Domains" value={(masterData.coreDomains || []).length} detail="Skill categories" icon={FiSettings} accent="purple" />
          <V2StatCard label="Employment Types" value={(masterData.employmentTypes || []).length} detail="Workforce contracts" icon={FiCheckCircle} accent="teal" />
          <V2StatCard label="TDS Sections" value={(masterData.tdsSections || []).length} detail="Tax filing options" icon={FiEdit3} accent="orange" />
        </SimpleGrid>
        )}

        <Tabs variant="unstyled" isLazy minW={0} maxW="100%">
          <TabList
            bg={cardBg}
            p={1.5}
            borderRadius="16px"
            borderWidth="1px"
            borderColor={borderColor}
            boxShadow={t.cardShadow}
            flexWrap={{ base: "nowrap", md: "wrap" }}
            overflowX={{ base: "auto", md: "visible" }}
            gap={1}
            display="flex"
            w={{ base: "full", md: "fit-content" }}
            maxW="100%"
            sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
          >
            {["Document Types", "Core Domains", "Skills", "Employment Types", "TDS Sections"].map((tabName) => (
              <Tab key={tabName} {...tabStyle}>
                {tabName}
              </Tab>
            ))}
          </TabList>

          <TabPanels mt={3} minW={0}>
            <TabPanel p={0} minW={0}>
              <Box bg={cardBg} p={{ base: 4, md: 5 }} borderRadius="18px" borderWidth="1px" borderColor={borderColor} boxShadow={t.cardShadow}>
                {renderTabContent("documentTypes", "Document Types", "e.g., Aadhar Card, Driving License, 12th Marksheet")}
              </Box>
            </TabPanel>
            <TabPanel p={0} minW={0}>
              <Box bg={cardBg} p={{ base: 4, md: 5 }} borderRadius="18px" borderWidth="1px" borderColor={borderColor} boxShadow={t.cardShadow}>
                {renderTabContent("coreDomains", "Core Domains", "e.g., MERN Stack, UI/UX, Sales")}
              </Box>
            </TabPanel>
            <TabPanel p={0} minW={0}>
              <Box bg={cardBg} p={{ base: 4, md: 5 }} borderRadius="18px" borderWidth="1px" borderColor={borderColor} boxShadow={t.cardShadow}>
                {renderDomainSkillsTab()}
              </Box>
            </TabPanel>
            <TabPanel p={0} minW={0}>
              <Box bg={cardBg} p={{ base: 4, md: 5 }} borderRadius="18px" borderWidth="1px" borderColor={borderColor} boxShadow={t.cardShadow}>
                {renderTabContent("employmentTypes", "Employment Types", "e.g., Full Time, Contractor, Intern")}
              </Box>
            </TabPanel>
            <TabPanel p={0} minW={0}>
              <Box bg={cardBg} p={{ base: 4, md: 5 }} borderRadius="18px" borderWidth="1px" borderColor={borderColor} boxShadow={t.cardShadow}>
                {renderTabContent("tdsSections", "TDS Sections", "e.g., 80C, 80D, HRA")}
              </Box>
            </TabPanel>
          </TabPanels>
        </Tabs>
      </VStack>

      <ConfirmationModal
        isOpen={itemToDelete !== null}
        onClose={() => setItemToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Item"
        description={`Are you sure you want to delete "${itemToDelete?.item}"?`}
        confirmText="Delete"
        cancelText="Cancel"
        isLoading={saving}
        tone="danger"
        note={itemToDelete?.category === "coreDomains" 
          ? "Warning: This will also permanently delete all skills mapped to this Core Domain." 
          : "This action cannot be undone."}
      />
    </Box>
  );
});

export default MasterSettingsPage;
