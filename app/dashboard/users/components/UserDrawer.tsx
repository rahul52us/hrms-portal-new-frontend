"use client";

import {
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Icon,
  Input,
  InputGroup,
  InputLeftAddon,
  InputRightElement,
  IconButton,
  SimpleGrid,
  Text,
  Textarea,
  useColorModeValue,
  VStack
} from "@chakra-ui/react";
import { useEffect, useMemo, useState } from "react";
import { Building2, Image as ImageIcon, Layers, Lock, User, Eye, EyeOff } from "lucide-react";
import DashboardDrawer from "../../../component/common/Drawer/DashboardDrawer";
import CustomInput from "../../../component/config/component/customInput/CustomInput";
import { genderOptions } from "../../../config/constant";
import ManagerHierarchy from "./ManagerHierarchy";
import { PrivateImage } from "@/app/component/common/PrivateImage";
import CreationOnboardingFields from "../../onboarding/CreationOnboardingFields";

const SectionCard = ({ title, icon, children }: any) => {
  const cardBg = useColorModeValue("gray.50", "gray.900");
  const cardBorder = useColorModeValue("gray.200", "gray.700");
  const iconBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const iconColor = useColorModeValue("blue.600", "blue.300");
  const titleColor = useColorModeValue("gray.700", "gray.200");

  return (
    <Box
      p={{ base: 4, md: 5 }}
      borderRadius="2xl"
      bg={cardBg}
      borderWidth="1px"
      borderColor={cardBorder}
    >
      <Flex align="center" mb={4} gap={2.5}>
        <Flex w="28px" h="28px" borderRadius="lg" bg={iconBg} color={iconColor} align="center" justify="center" flexShrink={0}>
          <Icon as={icon} boxSize={4} />
        </Flex>
        <Text fontSize="xs" fontWeight="800" color={titleColor} textTransform="uppercase" letterSpacing="wider">
          {title}
        </Text>
      </Flex>
      <Box>
        {children}
      </Box>
    </Box>
  );
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+()\-\s]{7,20}$/;

const getTodayDateValue = () => {
  const today = new Date();
  return today.toISOString().slice(0, 10);
};

const isFutureDate = (value?: string) => {
  if (!value) {
    return false;
  }

  const selectedDate = new Date(`${value}T00:00:00`);
  if (Number.isNaN(selectedDate.getTime())) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return selectedDate.getTime() > today.getTime();
};

const buildUserFormErrors = ({
  userForm,
  isSuperadmin,
  availableDepartments,
  officeLocationOptions,
  teamOptions,
  isDepartmentRequired,
}: {
  userForm: any;
  isSuperadmin: boolean;
  availableDepartments: string[];
  officeLocationOptions: { label: string; value: string }[];
  teamOptions: { label: string; value: string }[];
  isDepartmentRequired: boolean;
}) => {
  const errors: Record<string, string> = {};
  const trimmedEmployeeNumber = String(userForm.employeeNumber || "").trim();
  const trimmedName = String(userForm.name || "").trim();
  const trimmedEmail = String(userForm.username || "").trim().toLowerCase();
  const trimmedMobile = String(userForm.mobileNumber || "").trim();
  const trimmedDepartment = String(userForm.department || "").trim();
  const trimmedTeam = String(userForm.team || "").trim();
  const trimmedOfficeLocationId = String(userForm.officeLocationId || "").trim();
  const normalizedRole = String(userForm.role || "").trim().toLowerCase();
  const isCompanyAdminRole = normalizedRole === "admin";
  const isHrRole = normalizedRole === "hradmin" || normalizedRole === "hr";
  const hrScope = userForm.hrScope || {};
  const trimmedPassword = String(userForm.password || "");
  const trimmedConfirmPassword = String(userForm.confirmPassword || "");
  const requiresEmployeeCode = !isCompanyAdminRole;

  if (requiresEmployeeCode && !trimmedEmployeeNumber) {
    errors.employeeNumber = "Employee number is required.";
  } else if (
    requiresEmployeeCode &&
    (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/i.test(trimmedEmployeeNumber) ||
      trimmedEmployeeNumber.length > 40)
  ) {
    errors.employeeNumber =
      "Use up to 40 letters, numbers, or single hyphens.";
  }

  if (!trimmedName) {
    errors.name = "Full name is required.";
  }

  if (!trimmedEmail) {
    errors.username = "Email is required for account access.";
  } else if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.username = "Enter a valid email address.";
  }

  if (trimmedMobile && !PHONE_PATTERN.test(trimmedMobile)) {
    errors.mobileNumber = "Enter a valid mobile number.";
  }

  if (!String(userForm.role || "").trim()) {
    errors.role = "Role is required.";
  }

  if (normalizedRole === "hr" && (!Array.isArray(hrScope.departments) || hrScope.departments.length === 0)) {
    errors.hrScopeDepartments = "Select at least one department for scoped HR.";
  }

  if (isSuperadmin && !String(userForm.companyId || "").trim()) {
    errors.companyId = "Company selection is required.";
  }

  if (isDepartmentRequired && !trimmedDepartment) {
    errors.department = "Department is required for this role.";
  } else if (
    !isHrRole &&
    trimmedDepartment &&
    availableDepartments.length > 0 &&
    !availableDepartments.includes(trimmedDepartment)
  ) {
    errors.department = "Select a valid department for the chosen company.";
  }

  if (!isHrRole && trimmedTeam && !trimmedDepartment) {
    errors.team = "Select a department before assigning a team.";
  } else if (
    !isHrRole &&
    trimmedTeam &&
    teamOptions.length > 0 &&
    !teamOptions.some((team) => team.value === trimmedTeam)
  ) {
    errors.team = "Select a valid team for the chosen department.";
  }

  if (
    !isHrRole &&
    trimmedOfficeLocationId &&
    officeLocationOptions.length > 0 &&
    !officeLocationOptions.some((location) => location.value === trimmedOfficeLocationId)
  ) {
    errors.officeLocationId = "Select a valid office location for the chosen company.";
  }

  if (trimmedPassword && !/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/.test(trimmedPassword)) {
    errors.password =
      "Password must be 8+ characters with uppercase, lowercase, and a number.";
  }

  if (trimmedPassword && trimmedPassword !== trimmedConfirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (!userForm.id && !trimmedPassword && userForm.sendInvite === false) {
    errors.password = "Enter a password or send a setup invite.";
  }

  if (userForm.dateOfBirth && isFutureDate(userForm.dateOfBirth)) {
    errors.dateOfBirth = "Date of birth cannot be in the future.";
  }

  return errors;
};

/* ================= MAIN ================= */
const UserDrawer = ({
  isOpen,
  onClose,
  userForm,
  setUserForm,
  roleOptions,
  isSuperadmin,
  filteredCompanies,
  currentCompanyDepartments,
  departmentRecords = [],
  officeLocationOptions = [],
  borderColor,
  muted,
  currentCompanyName,
  managerCompanyId,
  updateRole,
  setManagerSelection,
  onSubmit,
  loading,
  canAssignManagers = true,
  companyCode = "",
}: any) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const activeDepartmentRecords = Array.isArray(departmentRecords) ? departmentRecords : [];
  const departmentNamesFromRecords = activeDepartmentRecords
    .map((department: any) => department?.departmentName)
    .filter(Boolean);
  const availableDepartments = isSuperadmin
    ? departmentNamesFromRecords.length
      ? departmentNamesFromRecords
      : filteredCompanies.find((company: any) => company?._id === userForm.companyId)?.departments || []
    : departmentNamesFromRecords.length
      ? departmentNamesFromRecords
      : currentCompanyDepartments || [];
  const selectedDepartmentRecord = activeDepartmentRecords.find(
    (department: any) =>
      String(department?.departmentName || "").toLowerCase() ===
      String(userForm.department || "").toLowerCase()
  );
  const teamOptions = (Array.isArray(selectedDepartmentRecord?.teams) ? selectedDepartmentRecord.teams : [])
    .filter((team: any) => team?.isActive !== false)
    .map((team: any) => ({
      label: team.name,
      value: team.name,
    }));
  const hrScope = userForm.hrScope || {
    departments: [],
    teams: [],
    officeLocationIds: [],
  };
  const selectedHrScopeDepartments = Array.isArray(hrScope.departments) ? hrScope.departments : [];
  const hrScopeTeamOptions = activeDepartmentRecords
    .filter((department: any) =>
      selectedHrScopeDepartments.some(
        (name: string) =>
          String(name || "").toLowerCase() ===
          String(department?.departmentName || "").toLowerCase()
      )
    )
    .flatMap((department: any) =>
      (Array.isArray(department?.teams) ? department.teams : [])
        .filter((team: any) => team?.isActive !== false)
        .map((team: any) => ({
          label: `${team.name} (${department.departmentName})`,
          value: team.name,
        }))
    )
    .filter(
      (team: any, index: number, arr: any[]) =>
        arr.findIndex((item: any) => item.value.toLowerCase() === team.value.toLowerCase()) === index
    );
  const isHrAdminRole = String(userForm.role || "").trim().toLowerCase() === "hradmin";
  const isScopedHrRole = String(userForm.role || "").trim().toLowerCase() === "hr";
  const isHrRole = isHrAdminRole || isScopedHrRole;
  const isDepartmentRequired = userForm.role === "departmenthead";
  const validationErrors = useMemo(
    () =>
      buildUserFormErrors({
        userForm,
        isSuperadmin,
        availableDepartments,
        officeLocationOptions,
        teamOptions,
        isDepartmentRequired,
      }),
    [
      availableDepartments,
      isDepartmentRequired,
      isSuperadmin,
      officeLocationOptions,
      teamOptions,
      userForm,
    ]
  );

  useEffect(() => {
    if (userForm?.pic?.file instanceof File) {
      const url = URL.createObjectURL(userForm.pic.file);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }

    setPreview(userForm?.pic?.url || null);
  }, [userForm?.pic]);

  const inputBg = useColorModeValue("white", "gray.800");
  const inputBorder = useColorModeValue("gray.300", "whiteAlpha.300");
  const todayDate = getTodayDateValue();
  const isCompanyAdminRole = String(userForm.role || "").trim().toLowerCase() === "admin";
  const roleTitle = isCompanyAdminRole
    ? "Company Admin"
    : isHrAdminRole
      ? "HR Admin"
      : isScopedHrRole
        ? "HR"
        : "Employee";
  const drawerTitlePrefix = userForm.id ? "Edit" : "Add";
  const drawerTitleSuffix = roleTitle;
  const subtitle = userForm.id ? `Update ${roleTitle.toLowerCase()} details` : `Create a new ${roleTitle.toLowerCase()}`;
  const submitLabel = userForm.id
    ? `Update ${roleTitle}`
    : `Create ${roleTitle}`;
  const roleLabel =
    roleOptions.find((roleOption: any) => roleOption.value === userForm.role)?.label ||
    userForm.role;

  useEffect(() => {
    if (!isOpen) {
      setSubmitAttempted(false);
    }
  }, [isOpen]);

  const handleValidatedSubmit = async () => {
    setSubmitAttempted(true);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    await onSubmit();
  };

  const footerContent = (
    <Flex gap={3} w="100%" justify="flex-end" flexWrap="wrap">
      <Button
        size="md"
        variant="outline"
        onClick={onClose}
        borderRadius="xl"
        fontWeight="600"
        flex={{ base: 1, sm: "0 0 auto" }}
        minW={{ sm: "120px" }}
      >
        Cancel
      </Button>
      <Button
        size="md"
        colorScheme="blue"
        bgGradient="linear(to-r, blue.500, purple.600)"
        _hover={{ bgGradient: "linear(to-r, blue.600, purple.700)" }}
        onClick={handleValidatedSubmit}
        isLoading={loading}
        borderRadius="xl"
        fontWeight="700"
        px={6}
        flex={{ base: 1, sm: "0 0 auto" }}
        minW={{ sm: "170px" }}
      >
        {submitLabel}
      </Button>
    </Flex>
  );

  return (
    <DashboardDrawer
      isOpen={isOpen}
      onClose={onClose}
      titlePrefix={drawerTitlePrefix}
      titleSuffix={drawerTitleSuffix}
      subtitle={subtitle}
      badgeLabel={roleLabel}
      footerContent={footerContent}
    >
      <VStack align="stretch" spacing={5}>
        {!isCompanyAdminRole && (
              <SectionCard title="Profile Image" icon={ImageIcon} color="purple">
                {preview ? (
                  <Flex direction="column" gap={4}>
                    <Box
                      borderRadius="lg"
                      overflow="hidden"
                      border="1px solid"
                      borderColor="gray.200"
                      maxW="200px"
                    >
                      <PrivateImage
                        src={preview}
                        alt="preview"
                        style={{
                          width: "100%",
                          height: "150px",
                          objectFit: "cover",
                        }}
                      />
                    </Box>
                    <Button
                      size="sm"
                      colorScheme="red"
                      variant="outline"
                      onClick={() =>
                        setUserForm((p: any) => ({
                          ...p,
                          pic: {
                            ...p.pic,
                            file: null,
                            url: "",
                            isDeleted: 1,
                            isAdd: 0,
                          },
                        }))
                      }
                    >
                      Remove Image
                    </Button>
                  </Flex>
                ) : (
                  <CustomInput
                    type="file-drag"
                    name="pic"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e: any) => {
                      const file = e.target.files?.[0];
                      if (!file) {
                        return;
                      }

                      setUserForm((p: any) => ({
                        ...p,
                        pic: {
                          ...p.pic,
                          file,
                          isAdd: 1,
                          isDeleted: 0,
                          url: "",
                        },
                      }));
                    }}
                  />
                )}
              </SectionCard>
            )}

            {/* EMPLOYEE */}
            <SectionCard title={`${roleTitle} Details`} icon={User} color="blue">
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                {!isCompanyAdminRole && (
                  <>
                    <FormControl
                      isInvalid={Boolean(
                        submitAttempted && validationErrors.employeeNumber
                      )}
                    >
                      <FormLabel fontSize="sm" fontWeight="600">
                        Employee Number
                      </FormLabel>
                      <InputGroup>
                        <InputLeftAddon fontWeight="700">
                          {`${companyCode || "COMPANY"}-`}
                        </InputLeftAddon>
                        <Input
                          name="employeeNumber"
                          placeholder="461"
                          value={userForm.employeeNumber}
                          maxLength={40}
                          textTransform="uppercase"
                          onChange={(event) => {
                            const rawValue = event.target.value.toUpperCase();
                            const prefix = companyCode
                              ? `${companyCode.toUpperCase()}-`
                              : "";
                            const employeeNumber =
                              prefix && rawValue.startsWith(prefix)
                                ? rawValue.slice(prefix.length)
                                : rawValue;
                            setUserForm((previous: any) => ({
                              ...previous,
                              employeeNumber,
                            }));
                          }}
                        />
                      </InputGroup>
                      <FormErrorMessage>
                        {validationErrors.employeeNumber}
                      </FormErrorMessage>
                    </FormControl>
                  </>
                )}
                <CustomInput
                  label="Full Name"
                  name="name"
                  placeholder="Enter full name"
                  value={userForm.name}
                  error={validationErrors.name}
                  showError={submitAttempted}
                  onChange={(e: any) =>
                    setUserForm((p: any) => ({ ...p, name: e.target.value }))
                  }
                />
                <CustomInput
                  label="Email"
                  name="username"
                  placeholder="Enter email address"
                  value={userForm.username}
                  error={validationErrors.username}
                  showError={submitAttempted}
                  onChange={(e: any) =>
                    setUserForm((p: any) => ({ ...p, username: e.target.value }))
                  }
                />
                {!isCompanyAdminRole && (
                  <>
                    <CustomInput
                      label="Phone Number (Optional)"
                      name="mobileNumber"
                      placeholder="Enter mobile number"
                      value={userForm.mobileNumber}
                      error={validationErrors.mobileNumber}
                      showError={submitAttempted}
                      onChange={(e: any) =>
                        setUserForm((p: any) => ({ ...p, mobileNumber: e.target.value }))
                      }
                    />
                    <CustomInput
                      label="Designation (Optional)"
                      name="designation"
                      placeholder="Enter designation"
                      value={userForm.designation}
                      error={validationErrors.designation}
                      showError={submitAttempted}
                      onChange={(e: any) =>
                        setUserForm((p: any) => ({ ...p, designation: e.target.value }))
                      }
                    />
                    <CustomInput
                      label="Date of Birth"
                      name="dateOfBirth"
                      type="date"
                      maxDate={todayDate}
                      value={userForm.dateOfBirth}
                      error={validationErrors.dateOfBirth}
                      showError={submitAttempted}
                      onChange={(e: any) =>
                        setUserForm((p: any) => ({ ...p, dateOfBirth: e.target.value }))
                      }
                    />
                    <CustomInput
                      type="select"
                      label="Gender"
                      name="gender"
                      placeholder="Select gender"
                      value={genderOptions.find((option: any) => option.value === userForm.gender) || null}
                      error={validationErrors.gender}
                      showError={submitAttempted}
                      onChange={(option: any) =>
                        setUserForm((p: any) => ({ ...p, gender: option?.value ?? "" }))
                      }
                      options={genderOptions}
                    />
                    <CustomInput
                      label="Joining Date"
                      name="joiningDate"
                      type="date"
                      value={userForm.joiningDate}
                      onChange={(e: any) =>
                        setUserForm((p: any) => ({ ...p, joiningDate: e.target.value }))
                      }
                    />
                    <CustomInput
                      label="Confirmation Date (Optional)"
                      name="confirmationDate"
                      type="date"
                      minDate={userForm.joiningDate || undefined}
                      value={userForm.confirmationDate}
                      onChange={(e: any) =>
                        setUserForm((p: any) => ({ ...p, confirmationDate: e.target.value }))
                      }
                    />
                    <CustomInput
                      label="Employment End Date (Optional)"
                      name="employmentEndDate"
                      type="date"
                      minDate={userForm.confirmationDate || userForm.joiningDate || undefined}
                      value={userForm.employmentEndDate}
                      onChange={(e: any) =>
                        setUserForm((p: any) => ({ ...p, employmentEndDate: e.target.value }))
                      }
                    />
                  </>
                )}
                <CustomInput
                  type="select"
                  label="Role"
                  name="role"
                  placeholder="Select role"
                  value={roleOptions.find((r: any) => r.value === userForm.role) || null}
                  error={validationErrors.role}
                  showError={submitAttempted}
                  onChange={(option: any) => updateRole(option?.value || "user")}
                  options={roleOptions}
                />
                {!isCompanyAdminRole && (
                  <>
                    {!isHrRole ? (
                      <>
                        <CustomInput
                          type="select"
                          label="Department"
                          name="department"
                          required={isDepartmentRequired}
                          placeholder="Select department"
                          value={
                            userForm.department
                              ? { 
                                  label: userForm.department?.departmentName || (typeof userForm.department === "string" ? userForm.department : ""), 
                                  value: userForm.department?.departmentName || (typeof userForm.department === "string" ? userForm.department : "") 
                                }
                              : null
                          }
                          error={validationErrors.department}
                          showError={submitAttempted}
                          onChange={(option: any) =>
                            setUserForm((p: any) => ({
                              ...p,
                              department: option?.value || "",
                              team: "",
                            }))
                          }
                          options={availableDepartments.map((department: string) => ({
                            label: department,
                            value: department,
                          }))}
                        />
                        <CustomInput
                          type="select"
                          label="Team (Optional)"
                          name="team"
                          placeholder={
                            userForm.department
                              ? teamOptions.length
                                ? "Select team"
                                : "No teams in selected department"
                              : "Select department first"
                          }
                          value={
                            userForm.team
                              ? { 
                                  label: userForm.team?.name || (typeof userForm.team === "string" ? userForm.team : ""), 
                                  value: userForm.team?.name || (typeof userForm.team === "string" ? userForm.team : "") 
                                }
                              : null
                          }
                          error={validationErrors.team}
                          showError={submitAttempted}
                          isClear
                          disabled={!userForm.department || teamOptions.length === 0}
                          onChange={(option: any) =>
                            setUserForm((p: any) => ({ ...p, team: option?.value || "" }))
                          }
                          options={teamOptions}
                        />
                        <CustomInput
                          type="select"
                          label="Office Location"
                          name="officeLocationId"
                          placeholder="Select office location"
                          value={
                            officeLocationOptions.find(
                              (location: any) => location.value === userForm.officeLocationId
                            ) || null
                          }
                          error={validationErrors.officeLocationId}
                          showError={submitAttempted}
                          isClear
                          onChange={(option: any) =>
                            setUserForm((p: any) => ({ ...p, officeLocationId: option?.value || "" }))
                          }
                          options={officeLocationOptions}
                          isSearchable
                        />
                      </>
                    ) : null}
                  </>
                )}
              </SimpleGrid>
              {userForm.id && !isCompanyAdminRole ? (
                <Box mt={4}>
                  <Text mb={2} fontSize="sm" fontWeight="600">
                    Change Reason
                  </Text>
                  <Textarea
                    value={userForm.changeReason || ""}
                    placeholder="Why is this employee assignment being changed?"
                    resize="vertical"
                    rows={3}
                    onChange={(event) =>
                      setUserForm((previous: any) => ({
                        ...previous,
                        changeReason: event.target.value,
                      }))
                    }
                  />
                  <Text mt={1} fontSize="xs" color={muted}>
                    Recorded when department, team, office, designation, manager,
                    or department-head status changes.
                  </Text>
                </Box>
              ) : null}

            </SectionCard>

            <SectionCard title="Authentication" icon={Lock} color="green">
              {userForm.id ? (
                <Text fontSize="sm" color={muted}>
                  Existing accounts use email and password access. Use status controls from the table to activate or deactivate access.
                </Text>
              ) : (
                <VStack align="stretch" spacing={4}>
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                    <Box>
                      <Text mb={2} fontSize="sm" fontWeight="600">
                        Initial Password
                      </Text>
                      <InputGroup>
                        <Input
                          type={showPassword ? "text" : "password"}
                          value={userForm.password || ""}
                          placeholder="Optional"
                          bg={inputBg}
                          borderColor={inputBorder}
                          borderRadius="xl"
                          minH="48px"
                          onChange={(event) =>
                            setUserForm((p: any) => ({ ...p, password: event.target.value }))
                          }
                        />
                        <InputRightElement>
                          <IconButton
                            aria-label="Toggle password visibility"
                            icon={<Icon as={showPassword ? EyeOff : Eye} color="gray.500" />}
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowPassword(!showPassword)}
                          />
                        </InputRightElement>
                      </InputGroup>
                      {submitAttempted && validationErrors.password ? (
                        <Text mt={1} fontSize="xs" color="red.500">
                          {validationErrors.password}
                        </Text>
                      ) : null}
                    </Box>
                    <Box>
                      <Text mb={2} fontSize="sm" fontWeight="600">
                        Confirm Password
                      </Text>
                      <InputGroup>
                        <Input
                          type={showPassword ? "text" : "password"}
                          value={userForm.confirmPassword || ""}
                          placeholder="Confirm optional password"
                          bg={inputBg}
                          borderColor={inputBorder}
                          borderRadius="xl"
                          minH="48px"
                          onChange={(event) =>
                            setUserForm((p: any) => ({
                              ...p,
                              confirmPassword: event.target.value,
                            }))
                          }
                        />
                        <InputRightElement>
                          <IconButton
                            aria-label="Toggle confirm password visibility"
                            icon={<Icon as={showPassword ? EyeOff : Eye} color="gray.500" />}
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowPassword(!showPassword)}
                          />
                        </InputRightElement>
                      </InputGroup>
                      {submitAttempted && validationErrors.confirmPassword ? (
                        <Text mt={1} fontSize="xs" color="red.500">
                          {validationErrors.confirmPassword}
                        </Text>
                      ) : null}
                    </Box>
                  </SimpleGrid>
                </VStack>
              )}
            </SectionCard>

            {/* COMPANY */}
            {isSuperadmin ? (
              <SectionCard title="Company" icon={Building2} color="purple">
                <VStack align="stretch" spacing={4}>
                  <CustomInput
                    type="select"
                    label="Select company"
                    name="companyId"
                    placeholder="Select company"
                    value={
                      filteredCompanies
                        .map((c: any) => ({ label: c.company_name, value: c._id }))
                        .find((option: any) => option.value === userForm.companyId) || null
                    }
                    error={validationErrors.companyId}
                    showError={submitAttempted}
                    onChange={(option: any) =>
                      setUserForm((p: any) => ({
                        ...p,
                        companyId: option?.value || "",
                        department: "",
                        team: "",
                        hrScope: {
                          departments: [],
                          teams: [],
                          officeLocationIds: [],
                        },
                        officeLocationId: "",
                      }))
                    }
                    options={filteredCompanies.map((c: any) => ({
                      label: c.company_name,
                      value: c._id,
                    }))}
                    isSearchable
                  />
                </VStack>
              </SectionCard>
            ) : null}

            {isScopedHrRole ? (
              <SectionCard title="HR Scope" icon={Building2} color="orange">
                <VStack align="stretch" spacing={4}>
                  <Text fontSize="sm" color={muted}>
                    This HR account can manage employees only inside the selected scope.
                  </Text>
                  <CustomInput
                    type="select"
                    label="Departments"
                    name="hrScopeDepartments"
                    placeholder="Select departments"
                    value={selectedHrScopeDepartments.map((department: string) => ({
                      label: department,
                      value: department,
                    }))}
                    error={validationErrors.hrScopeDepartments}
                    showError={submitAttempted}
                    isMulti
                    onChange={(options: any) =>
                      setUserForm((p: any) => ({
                        ...p,
                        hrScope: {
                          ...(p.hrScope || {}),
                          departments: (Array.isArray(options) ? options : []).map((option: any) => option.value),
                          teams: [],
                        },
                      }))
                    }
                    options={availableDepartments.map((department: string) => ({
                      label: department,
                      value: department,
                    }))}
                  />
                  <CustomInput
                    type="select"
                    label="Teams (Optional)"
                    name="hrScopeTeams"
                    placeholder={
                      selectedHrScopeDepartments.length
                        ? "Select teams to narrow scope"
                        : "Select departments first"
                    }
                    value={(Array.isArray(hrScope.teams) ? hrScope.teams : []).map((team: string) => ({
                      label: team,
                      value: team,
                    }))}
                    isMulti
                    disabled={selectedHrScopeDepartments.length === 0 || hrScopeTeamOptions.length === 0}
                    onChange={(options: any) =>
                      setUserForm((p: any) => ({
                        ...p,
                        hrScope: {
                          ...(p.hrScope || {}),
                          teams: (Array.isArray(options) ? options : []).map((option: any) => option.value),
                        },
                      }))
                    }
                    options={hrScopeTeamOptions}
                  />
                  <CustomInput
                    type="select"
                    label="Office Locations (Optional)"
                    name="hrScopeOfficeLocations"
                    placeholder="Select locations to narrow scope"
                    value={officeLocationOptions.filter((location: any) =>
                      (Array.isArray(hrScope.officeLocationIds) ? hrScope.officeLocationIds : []).includes(location.value)
                    )}
                    isMulti
                    onChange={(options: any) =>
                      setUserForm((p: any) => ({
                        ...p,
                        hrScope: {
                          ...(p.hrScope || {}),
                          officeLocationIds: (Array.isArray(options) ? options : []).map((option: any) => option.value),
                        },
                      }))
                    }
                    options={officeLocationOptions}
                  />
                </VStack>
              </SectionCard>
            ) : null}

            {/* HIERARCHY */}
            {!isCompanyAdminRole && (
              <SectionCard title="Reporting Manager" icon={Layers} color="orange">
                {!canAssignManagers ? (
                  <Text fontSize="sm" color={muted}>
                    Manager assignment is disabled for this account.
                  </Text>
                ) : null}
                <ManagerHierarchy
                  selectedManager={userForm.reportingManager}
                  managerCompanyId={managerCompanyId}
                  currentUserId={userForm.id}
                  createCompany={userForm.createCompany}
                  muted={muted}
                  borderColor={borderColor}
                  onChange={setManagerSelection}
                  isDisabled={!canAssignManagers}
                />
              </SectionCard>
            )}

            {!userForm.id && <CreationOnboardingFields value={userForm.onboarding} disabled={loading} onChange={(onboarding) => setUserForm((previous: any) => ({ ...previous, onboarding }))} />}
      </VStack>
    </DashboardDrawer>
  );
};

export default UserDrawer;
