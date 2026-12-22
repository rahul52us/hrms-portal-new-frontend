"use client";

import {
  Badge,
  Box,
  Button,
  FormControl,
  FormLabel,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react";
import ReactSelect from "react-select";
import CreationOnboardingFields from "../../onboarding/CreationOnboardingFields";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  bulkForm: any;
  setBulkForm: any;
  isSuperadmin: boolean;
  managedCompanies: any[];
  filteredCompanies: any[];
  borderColor: string;
  tableHeadBg: string;
  muted: string;
  uploadRoleOptions: Array<{
    value: string;
    label: string;
    description: string;
  }>;

  getRootProps: any;
  getInputProps: any;
  isDragActive: boolean;

  selectedFile: File | null;
  setSelectedFile: (_file: File | null) => void;

  preview: any[];
  loading: boolean;

  onDownloadTemplate: () => void;
  onUpload: () => void;
};

const BulkUploadModal = ({
  isOpen,
  onClose,
  bulkForm,
  setBulkForm,
  isSuperadmin,
  filteredCompanies,
  borderColor,
  tableHeadBg,
  muted,
  uploadRoleOptions,
  getRootProps,
  getInputProps,
  isDragActive,
  selectedFile,
  setSelectedFile,
  preview,
  loading,
  onDownloadTemplate,
  onUpload,
}: Props) => {
  const t = useWorkspaceV2Tokens();
  const dropzoneHoverBg = t.hoverSurfaceBg;
  const emptyStateBg = t.subtleSurfaceBg;
  const selectStyles = {
    control: (base: any) => ({
      ...base,
      borderRadius: "12px",
      borderColor: "inherit",
      "&:hover": {
        borderColor: "inherit",
      },
    }),
    menu: (base: any) => ({
      ...base,
      borderRadius: "12px",
      zIndex: 9999,
    }),
  };

  const companyOptions = filteredCompanies.map((c: any) => ({
    label: c.company_name,
    value: c._id,
  }));

  const selectedOption = companyOptions.find(
    (opt) => opt.value === bulkForm.companyId
  );
  const selectedUploadOption = uploadRoleOptions.find(
    (opt) => opt.value === bulkForm.uploadRole
  );
  const expectedColumns = [
    "Employee Number",
    "Employee Name",
    "Phone Number",
    "Email ID",
    "Department",
    "Team (Optional)",
    "City",
    "State",
    "Designation",
    "Joining Date",
    "Reporting Manager Email (Optional)",
    "Password",
  ];
  const companyReady = Boolean(bulkForm.companyId);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="6xl" motionPreset="slideInBottom" scrollBehavior="inside">
      <ModalOverlay backdropFilter="blur(6px)" />

      <ModalContent className="apk-bottom-sheet" bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="20px" boxShadow={t.hoverShadow}>
        <ModalHeader borderBottomWidth="1px" borderColor={t.subtleBorderColor}>Bulk Upload Employees</ModalHeader>
        <ModalCloseButton />

        <ModalBody>
          <VStack align="stretch" spacing={5}>
            {/* ================= COMPANY SELECTION ================= */}
            {isSuperadmin && (
              <Box
                borderWidth="1px"
                borderColor={borderColor}
                p={4}
                borderRadius="xl"
              >
                <FormControl isRequired>
                  <FormLabel fontWeight="bold">Select Company</FormLabel>
                  <ReactSelect
                    placeholder="Search and choose company..."
                    options={companyOptions}
                    value={selectedOption}
                    onChange={(opt: any) =>
                      setBulkForm((p: any) => ({
                        ...p,
                        companyId: opt?.value || "",
                        createCompany: false,
                      }))
                    }
                    styles={selectStyles}
                  />
                </FormControl>
              </Box>
            )}

            <Box
              borderWidth="1px"
              borderColor={borderColor}
              p={4}
              borderRadius="xl"
            >
              <FormControl isRequired>
                <FormLabel fontWeight="bold">Select Employee Type</FormLabel>
                <ReactSelect
                  placeholder="Select the employee level you want to create..."
                  options={uploadRoleOptions}
                  value={
                    selectedUploadOption
                      ? {
                          label: selectedUploadOption.label,
                          value: selectedUploadOption.value,
                        }
                      : null
                  }
                  onChange={(opt: any) =>
                    setBulkForm((prev: any) => ({
                      ...prev,
                      uploadRole: opt?.value || "",
                    }))
                  }
                  styles={selectStyles}
                />
              </FormControl>

              {selectedUploadOption && (
                <VStack align="start" spacing={1} mt={3}>
                  <Text fontSize="sm" fontWeight="semibold">
                    {selectedUploadOption.label}
                  </Text>
                  <Text fontSize="sm" color={muted}>
                    {selectedUploadOption.description}
                  </Text>
                  <Text fontSize="xs" color={muted}>
                    Expected columns: {expectedColumns.join(", ")}
                  </Text>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onDownloadTemplate}
                    isDisabled={!companyReady || !bulkForm.uploadRole}
                  >
                    Download Dummy Template
                  </Button>
                </VStack>
              )}
            </Box>

            <CreationOnboardingFields bulk value={bulkForm.onboarding} disabled={loading} onChange={(onboarding) => setBulkForm((previous: any) => ({ ...previous, onboarding }))} />
            {/* ================= DROPZONE ================= */}
            {companyReady && bulkForm.uploadRole ? (
              <Box
                {...getRootProps()}
                borderWidth="2px"
                borderStyle="dashed"
                borderColor={isDragActive ? "blue.400" : borderColor}
                borderRadius="2xl"
                p={8}
                textAlign="center"
                cursor="pointer"
                bg={isDragActive ? "blue.50" : "transparent"}
                _hover={{ bg: dropzoneHoverBg }}
                transition="all 0.2s"
              >
                <input {...getInputProps()} />

                <Text fontWeight="bold">Drag & drop Excel file here</Text>

                <Text fontSize="sm" color={muted} mt={2}>
                  Upload `.xlsx` / `.xls` for <strong>{selectedUploadOption?.label || "employees"}</strong>.
                </Text>

                {selectedFile && (
                  <Text mt={3} color="blue.500" fontSize="sm" fontWeight="semibold">
                    Selected: {selectedFile.name}
                  </Text>
                )}
              </Box>
            ) : (
              <Box
                borderWidth="1px"
                borderColor={borderColor}
                p={8}
                borderRadius="2xl"
                bg={emptyStateBg}
                textAlign="center"
              >
                <Text color={muted} fontStyle="italic">
                  Please select a company and the employee type you want to create before uploading the Excel file.
                </Text>
              </Box>
            )}

            {/* ================= PREVIEW ================= */}
            {preview.length > 0 && (
              <Box>
                <Text fontWeight="bold" mb={3}>
                  Preview ({preview.length} rows)
                </Text>

                <TableContainer
                  borderWidth="1px"
                  borderColor={borderColor}
                  borderRadius="xl"
                  maxH="400px"
                  overflowY="auto"
                >
                  <Table size="sm">
                    <Thead bg={tableHeadBg}>
                      <Tr>
                        <Th>Row</Th>
                        <Th>Name</Th>
                        <Th>Phone Number</Th>
                        <Th>Email</Th>
                        <Th>Department</Th>
                        <Th>Team</Th>
                        <Th>City</Th>
                        <Th>State</Th>
                        <Th>Role</Th>
                        <Th>Company Status</Th>
                        <Th>Reporting Manager</Th>
                        <Th>Action</Th>
                        {bulkForm.onboarding && <Th>Onboarding</Th>}
                        <Th>Errors</Th>
                      </Tr>
                    </Thead>

                    <Tbody>
                      {loading ? (
                        <Tr>
                          <Td colSpan={bulkForm.onboarding ? 14 : 13} textAlign="center" py={6}>
                            Loading preview...
                          </Td>
                        </Tr>
                      ) : (
                        preview.map((row: any) => (
                          <Tr key={row.rowNumber}>
                            <Td>{row.rowNumber}</Td>
                            <Td fontWeight="medium">{row.name}</Td>
                            <Td>{row.mobileNumber || "--"}</Td>
                            <Td>{row.username}</Td>
                            <Td>{row.department || "--"}</Td>
                            <Td>{row.team || "--"}</Td>
                            <Td>{row.city || "--"}</Td>
                            <Td>{row.state || "--"}</Td>
                            <Td>
                              <Badge variant="outline">{row.role}</Badge>
                            </Td>

                            <Td>
                              <Badge
                                colorScheme={
                                  row.companyStatus === "EXISTS"
                                    ? "green"
                                    : "purple"
                                }
                              >
                                {row.company}
                              </Badge>
                            </Td>

                            <Td>
                              {row.reportingManager?.name || row.reportingManager?.username || "--"}
                            </Td>

                            <Td>
                              <Badge
                                colorScheme={
                                  row.action === "CREATE" ? "blue" : "red"
                                }
                              >
                                {row.action}
                              </Badge>
                            </Td>

                            {bulkForm.onboarding && <Td><Badge colorScheme={row.onboardingPlanned ? "blue" : "gray"}>{row.onboardingPlanned ? "Planned" : "Not assigned"}</Badge></Td>}
                            <Td>
                              {row.errors?.length > 0 ? (
                                <Text color="red.500" fontSize="xs">
                                  {row.errors.join(", ")}
                                </Text>
                              ) : (
                                <Text fontSize="xs" color={muted}>
                                  Ready
                                </Text>
                              )}
                            </Td>
                          </Tr>
                        ))
                      )}
                    </Tbody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button
            variant="ghost"
            onClick={() => {
              onClose();
              setSelectedFile(null);
            }}
          >
            Cancel
          </Button>

          <Button
            colorScheme="purple"
            onClick={onUpload}
            isLoading={loading}
            isDisabled={!selectedFile || !companyReady || !bulkForm.uploadRole}
            ml={3}
          >
            Upload Employees
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default BulkUploadModal;
