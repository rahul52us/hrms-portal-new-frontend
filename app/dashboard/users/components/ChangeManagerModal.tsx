import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  Button,
  VStack,
  HStack,
  Text,
  Badge,
  useToast,
  useColorModeValue,
} from "@chakra-ui/react";
import { useState, useEffect } from "react";
import ManagerHierarchy from "./ManagerHierarchy";
import { observer } from "mobx-react-lite";
import stores from "../../../store/stores";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onRefresh: () => void;
};

const ChangeManagerModal = observer(({ isOpen, onClose, user, onRefresh }: Props) => {
  const { userStore, auth } = stores;
  const toast = useToast();
  const [selectedManager, setSelectedManager] = useState<any>(null);
  const t = useWorkspaceV2Tokens();

  const borderColor = t.borderColor;
  const muted = t.mutedColor;
  const bg = t.surfaceBg;

  useEffect(() => {
    if (isOpen && user) {
      if (user.reportingManager) {
        setSelectedManager(
          typeof user.reportingManager === 'object' ? user.reportingManager._id : user.reportingManager
        );
      } else {
        setSelectedManager(null);
      }
    }
  }, [isOpen, user]);

  const handleSave = async () => {
    if (!user?._id) return;
    try {
      const managerId = typeof selectedManager === 'object' ? (selectedManager?.value || selectedManager?._id) : selectedManager;
      if (managerId && String(managerId) === String(user._id)) {
        toast({
          title: "Invalid reporting manager",
          description: "An employee cannot be their own reporting manager.",
          status: "error",
          duration: 4000,
          isClosable: true,
        });
        return;
      }

      await userStore.updateReportingManager(user._id, managerId || null);
      onRefresh();
      onClose();
    } catch (error: any) {
      toast({
        title: "Unable to update reporting manager",
        description: error?.error || error?.message || "Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const getCompanyId = (u: any) => {
    if (!u) return undefined;
    if (u.company && typeof u.company === 'object') return u.company._id || u.company.id;
    if (typeof u.company === 'string') return u.company;
    if (u.companyId && typeof u.companyId === 'object') return u.companyId._id || u.companyId.id;
    if (typeof u.companyId === 'string') return u.companyId;
    
    // Fallback for non-superadmin HRs where the user list might not populate company
    if (auth?.company) return auth.company;
    return undefined;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered motionPreset="slideInBottom" scrollBehavior="inside" size="md">
      <ModalOverlay backdropFilter="blur(4px)" />
      <ModalContent className="apk-bottom-sheet" bg={bg} borderWidth="1px" borderColor={borderColor} borderRadius="20px" boxShadow={t.hoverShadow}>
        <ModalHeader borderBottomWidth="1px" borderColor={borderColor}>
          Change Reporting Manager
        </ModalHeader>
        <ModalCloseButton />
        
        <ModalBody py={5}>
          <VStack align="stretch" spacing={4}>
            <HStack
              justify="space-between"
              p={3}
              borderRadius="14px"
              bg={t.subtleSurfaceBg}
              borderWidth="1px"
              borderColor={t.subtleBorderColor}
            >
              <Text fontWeight="600" fontSize="sm" color={muted}>Employee</Text>
              <Badge bg={t.pillBg} color={t.pillColor} borderRadius="full" px={3} py={0.5} fontSize="xs" fontWeight="700">
                {user?.name || user?.username}
              </Badge>
            </HStack>
            
            <ManagerHierarchy
              selectedManager={selectedManager}
              managerCompanyId={getCompanyId(user)}
              currentUserId={String(user?._id || "")}
              createCompany={false}
              muted={muted}
              borderColor={borderColor}
              onChange={(val) => setSelectedManager(val)}
            />
          </VStack>
        </ModalBody>

        <ModalFooter borderTopWidth="1px" borderColor={borderColor} gap={3}>
          <Button variant="ghost" borderRadius="full" onClick={onClose} isDisabled={userStore.submitting}>
            Cancel
          </Button>
          <Button
            colorScheme="blue"
            borderRadius="full"
            px={5}
            bgGradient={`linear(to-r, ${t.accentHex}, #7C3AED)`}
            onClick={handleSave}
            isLoading={userStore.submitting}
          >
            Save Changes
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
});

export default ChangeManagerModal;
