import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Input,
  SimpleGrid,
  VStack,
  Text,
  useColorModeValue,
  HStack,
  Stack,
  Divider,
  InputGroup,
  InputLeftAddon,
} from "@chakra-ui/react";
import { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import * as yup from "yup";
import { FormErrorMessage } from "@chakra-ui/react";
import { User, Calendar, Users, Briefcase, Image as ImageIcon, Trash2 } from "lucide-react";
import AppSelect from "@/app/component/common/AppSelect/AppSelect";
import CustomInput from "../../../../component/config/component/customInput/CustomInput";
import stores from "@/app/store/stores";
import { PrivateImage } from "@/app/component/common/PrivateImage";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

type Props = {
  data: any;
  user?: any;
  onSave: (payload: any) => void;
  isSaving: boolean;
};

const PersonalDetailsForm = observer(({ data, user, onSave, isSaving }: Props) => {
  const [errors, setErrors] = useState<any>({});

  const schema = yup.object().shape({
    employeeNumber: yup.string().required("Employee Number is required"),
    fullName: yup.string().required("Full Name is required"),
    designation: yup.string().required("Designation is required"),
    department: yup.string().required("Department is required"),
    officeLocation: yup.string().required("Location is required"),
    dateOfBirth: yup.string().required("Date of Birth is required"),
    gender: yup.string().required("Gender is required"),
    bloodGroup: yup.string().nullable().optional(),
    religion: yup.string().nullable().optional(),
    nationality: yup.string().nullable().optional(),
    knownAs: yup.string().required("Known As is required"),
    fatherHusbandName: yup.string().required("Father/Husband Name is required"),
    maritalStatus: yup.string().required("Marital Status is required"),
    mobileNumber: yup.string().required("Mobile Number is required"),
    email: yup.string().email("Invalid email").required("Work Email is required"),
    personalEmail: yup.string().email("Invalid email").required("Personal Email is required"),
    emergencyContactName: yup.string().required("Emergency Contact Name is required"),
    emergencyContactNumber: yup.string().required("Emergency Contact Number is required"),
    address: yup.string().required("Street Address is required"),
    city: yup.string().required("City is required"),
    state: yup.string().required("State is required"),
    country: yup.string().required("Country is required"),
    postalCode: yup.string().required("Pincode is required"),
  });

  const [formData, setFormData] = useState<any>({
    pic: { file: null, url: "", isDeleted: 0, isAdd: 0 },
    expectedPhotoUrl: "",
    employeeNumber: "",
    designation: "",
    fullName: "",
    knownAs: "",
    maritalStatus: "",
    anniversaryDate: "",
    fatherHusbandName: "",
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    religion: "",
    nationality: "",
    mobileNumber: "",
    email: "",
    personalEmail: "",
    emergencyContactName: "",
    emergencyContactNumber: "",
    address: "",
    city: "",
    state: "",
    country: "",
    postalCode: "",
  });

  const resolvedCompanyCode = (() => {
    const direct =
      user?.companyCode ||
      user?.company?.companyCode ||
      user?.companyDetails?.companyCode ||
      stores.auth?.user?.companyDetails?.companyCode ||
      stores.companyStore?.companies?.data?.find(
        (c: any) =>
          String(c?._id) ===
          String(stores.companyStore?.getActiveCompanyId?.() || "")
      )?.companyCode;
    if (direct) return String(direct).trim().toUpperCase();
    const rawCode = String(user?.code || user?.employeeNumber || "").trim().toUpperCase();
    if (rawCode.includes("-")) return rawCode.split("-")[0];
    return "EMP";
  })();

  // Premium V2 color tokens
  const t = useWorkspaceV2Tokens();
  const cardBorder = t.borderColor;
  const labelColor = t.bodyColor;
  const headerGradient = `linear(to-r, ${t.accentHex}, #7C3AED)`;
  const sectionTitleColor = t.pillColor;
  const muted = t.mutedColor;
  const photoBackground = t.subtleSurfaceBg;
  const photoFrame = t.surfaceBg;
  const photoBorder = t.borderColor;
  const [previewUrl, setPreviewUrl] = useState("");
  useEffect(() => {
    if (!(formData.pic?.file instanceof File)) { setPreviewUrl(""); return; }
    const url = URL.createObjectURL(formData.pic.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [formData.pic?.file]);

  useEffect(() => {
    const cId = user?.company?._id || user?.companyId || stores.companyStore.getActiveCompanyId();
    if (!stores.departmentStore.departments || stores.departmentStore.departments.length === 0) {
      stores.departmentStore.fetchDepartments(cId, 1, 100);
    }
    stores.locationStore.fetchLocations(cId, 1, 100, "", true);
  }, [user]);

  useEffect(() => {
    if (data?.personalDetails || user) {
      const genderStringMap: Record<number, string> = { 1: "male", 2: "female", 3: "other" };
      setFormData({
        pic: user?.pic ? { ...user.pic, file: null, isAdd: 0, isDeleted: 0, url: user.pic.url || "" } : { file: null, isAdd: 0, isDeleted: 0, url: "" },
        expectedPhotoUrl: user?.pic?.url || "",
        employeeNumber: user?.employeeNumber || user?.code || "",
        designation: user?.designation || "",
        department: (user?.department?.departmentName || stores.departmentStore.departments?.find((dept: any) => dept._id === String(user?.department?._id || user?.department))?.departmentName || user?.department || "").toString(),
        officeLocation: (user?.officeLocation?._id || user?.officeLocation || "").toString(),
        fullName: user?.name || "",
        knownAs: data?.personalDetails?.knownAs || "",
        maritalStatus: data?.personalDetails?.maritalStatus || "",
        anniversaryDate: data?.personalDetails?.anniversaryDate
          ? new Date(data.personalDetails.anniversaryDate).toISOString().split("T")[0]
          : "",
        fatherHusbandName: data?.personalDetails?.fatherHusbandName || "",
        dateOfBirth: user?.dateOfBirth
          ? new Date(user.dateOfBirth).toISOString().split("T")[0]
          : "",
        gender: user?.gender ? genderStringMap[user.gender] || "" : "",
        bloodGroup: data?.personalDetails?.bloodGroup || "",
        religion: data?.personalDetails?.religion || "",
        nationality: data?.personalDetails?.nationality || "",
        mobileNumber: user?.mobileNumber || "",
        email: user?.username || "",
        personalEmail: data?.personalDetails?.personalEmail || "",
        emergencyContactName: data?.personalDetails?.emergencyContactName || "",
        emergencyContactNumber: data?.personalDetails?.emergencyContactNumber || "",
        address: user?.address || "",
        city: user?.city || "",
        state: user?.state || "",
        country: user?.country || "",
        postalCode: user?.postalCode || "",
      });
    }
  }, [data, user, user?.pic?.url]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev: any) => ({ ...prev, [name]: undefined }));
    }
  };

  useEffect(() => {
    setFormData(prev => {
      const department = stores.departmentStore.departments?.find((item: any) => item._id === prev.department);
      return department ? { ...prev, department: department.departmentName } : prev;
    });
  }, [stores.departmentStore.departments]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      await schema.validate(formData, { abortEarly: false });
      setErrors({});
      
      const payload = { ...formData };
      if (!payload.department) delete payload.department;
      if (!payload.officeLocation) delete payload.officeLocation;

      onSave(payload);
    } catch (err: any) {
      console.error("Validation error:", err);
      const newErrors: any = {};
      if (err.inner && err.inner.length > 0) {
        err.inner.forEach((error: any) => {
          if (error.path) {
            newErrors[error.path] = error.message;
          }
        });
      } else if (err.path) {
        newErrors[err.path] = err.message;
      }
      setErrors(newErrors);
    }
  };

  return (
    <Box as="form" onSubmit={handleSubmit} noValidate>
      <VStack spacing={4} align="stretch">
        <Box 
          p={{ base: 4, md: 5 }} 
          borderWidth="1px" 
          borderColor={cardBorder} 
          borderRadius="18px" 
          bg={t.surfaceBg} 
          boxShadow={t.cardShadow}
        >
          <HStack spacing={3} align="center" mb={4} pb={3.5} borderBottomWidth="1px" borderColor={t.subtleBorderColor}>
            <Box display="inline-flex" p={2} borderRadius="10px" bg={t.pillBg} color={t.pillColor}>
              <User size={18} />
            </Box>
            <Box>
              <Text fontSize="md" fontWeight="800" color={t.headingColor} letterSpacing="tight">
                Personal Information
              </Text>
              <Text fontSize="xs" color={muted} fontWeight="500">
                Manage basic identity and relationship details.
              </Text>
            </Box>
          </HStack>
          <VStack spacing={5} align="stretch">
            <Box>
              {formData.pic?.url || formData.pic?.file ? (
                <Stack 
                  direction={{ base: "column", sm: "row" }}
                  spacing={6} 
                  align={{ base: "center", sm: "center" }} 
                  bg={photoBackground}
                  p={{ base: 4, sm: 6 }} 
                  borderRadius="2xl" 
                  border="1px dashed" 
                  borderColor={photoBorder}
                  textAlign={{ base: "center", sm: "left" }}
                >
                  <Box
                    borderRadius="full"
                    overflow="hidden"
                    border="4px solid"
                    borderColor={photoFrame}
                    boxShadow="md"
                    w={{ base: "100px", sm: "120px" }}
                    h={{ base: "100px", sm: "120px" }}
                    flexShrink={0}
                  >
                    <PrivateImage
                      src={previewUrl || formData.pic.url || ""}
                      alt="preview"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </Box>
                  <VStack align={{ base: "center", sm: "start" }} spacing={2} flex="1">
                    <Flex w="full" justify={{ base: "center", sm: "space-between" }} align="center" gap={3} flexWrap="wrap">
                      <Text fontSize={{ base: "md", sm: "lg" }} fontWeight="800" color={sectionTitleColor} letterSpacing="tight">
                        Profile Picture
                      </Text>
                      <Button
                        colorScheme="blue"
                        type="submit"
                        isLoading={isSaving}
                        size="sm"
                        h="36px"
                        px={5}
                        borderRadius="full"
                        fontWeight="700"
                        whiteSpace="nowrap"
                      >
                        Save Personal Details
                      </Button>
                    </Flex>
                    <Text fontSize={{ base: "xs", sm: "sm" }} color={muted} fontWeight="500">
                      A picture helps your team recognize you.
                    </Text>
                    <Button
                      size="sm"
                      colorScheme="red"
                      variant="outline"
                      borderRadius="lg"
                      borderWidth="2px"
                      leftIcon={<Trash2 size={16} />}
                      mt={2}
                      _hover={{ bg: "red.50" }}
                      _dark={{ _hover: { bg: "red.900" } }}
                      onClick={() =>
                        setFormData((p: any) => ({
                          ...p,
                          pic: { file: null, url: "", isDeleted: 1, isAdd: 0 },
                        }))
                      }
                    >
                      Remove Photo
                    </Button>
                  </VStack>
                </Stack>
              ) : (
                <Box>
                  <Flex justify="space-between" align="center" mb={4} gap={3} flexWrap="wrap">
                    <Text fontSize="md" fontWeight="800" color={sectionTitleColor} textTransform="uppercase" letterSpacing="widest">
                      Profile Image
                    </Text>
                    <Button
                      colorScheme="blue"
                      type="submit"
                      isLoading={isSaving}
                      size="sm"
                      h="36px"
                      px={5}
                      borderRadius="full"
                      fontWeight="700"
                      whiteSpace="nowrap"
                    >
                      Save Personal Details
                    </Button>
                  </Flex>
                  <CustomInput
                    type="file-drag"
                    name="pic"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e: any) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setFormData((p: any) => ({
                        ...p,
                        pic: { file, url: "", isDeleted: 0, isAdd: 1 },
                      }));
                    }}
                  />
                </Box>
              )}
            </Box>

            <Divider borderColor={cardBorder} />

            <Box>
              <Text fontSize="md" fontWeight="800" color={sectionTitleColor} textTransform="uppercase" letterSpacing="widest" mb={4}>
                Identity & Role
              </Text>
              <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4}>
                <FormControl isInvalid={!!errors.employeeNumber} isRequired minW={0} gridColumn={{ base: "span 1", md: "span 2", xl: "span 1" }}>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Employee Number</span>
                  </FormLabel>
                  <InputGroup size="lg" w="full" minW={0}>
                    <InputLeftAddon
                      fontWeight="700"
                      fontSize="xs"
                      px={3}
                      bg={useColorModeValue("gray.50", "whiteAlpha.100")}
                      border="1px solid"
                      borderColor={useColorModeValue("gray.300", "whiteAlpha.300")}
                      borderRight="none"
                      borderLeftRadius="xl"
                      flexShrink={0}
                    >
                      {`${resolvedCompanyCode}-`}
                    </InputLeftAddon>
                    <Input
                      name="employeeNumber"
                      value={formData.employeeNumber}
                      onChange={(e) => {
                        const rawValue = e.target.value.toUpperCase();
                        const prefix = resolvedCompanyCode && resolvedCompanyCode !== "EMP" ? `${resolvedCompanyCode}-` : "";
                        const employeeNumber = prefix && rawValue.startsWith(prefix) ? rawValue.slice(prefix.length) : rawValue;
                        setFormData((p: any) => ({ ...p, employeeNumber }));
                        if (errors.employeeNumber) {
                          setErrors((prev: any) => ({ ...prev, employeeNumber: undefined }));
                        }
                      }}
                      placeholder="001"
                      maxLength={40}
                      minW={0}
                      textTransform="uppercase"
                      variant="outline"
                      borderWidth="1px"
                      borderColor={useColorModeValue("gray.300", "whiteAlpha.300")}
                      bg={useColorModeValue("white", "whiteAlpha.50")}
                      _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                      fontSize="sm"
                      borderRightRadius="xl"
                      borderLeftRadius="none"
                    />
                  </InputGroup>
                {errors.employeeNumber && <FormErrorMessage>{errors.employeeNumber}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.fullName} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><User size={14} /><span>Full Name</span></HStack>
                  </FormLabel>
                  <Input
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Full name"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.fullName && <FormErrorMessage>{errors.fullName}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.designation} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><Briefcase size={14} /><span>Designation</span></HStack>
                  </FormLabel>
                  <Input
                    name="designation"
                    value={formData.designation}
                    onChange={handleChange}
                    placeholder="Designation"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.designation && <FormErrorMessage>{errors.designation}</FormErrorMessage>}</FormControl>
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mt={4}>
                <FormControl isInvalid={!!errors.department} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><Briefcase size={14} /><span>Department</span></HStack>
                  </FormLabel>
                  <AppSelect
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  >
                    <option value="">Select department</option>
                    {stores.departmentStore.departments?.map((dept: any) => (
                      <option key={dept._id} value={dept.departmentName}>{dept.departmentName}</option>
                    ))}
                  </AppSelect>
                {errors.department && <FormErrorMessage>{errors.department}</FormErrorMessage>}</FormControl>
                
                <FormControl isInvalid={!!errors.officeLocation} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><Briefcase size={14} /><span>Location</span></HStack>
                  </FormLabel>
                  <AppSelect
                    name="officeLocation"
                    value={formData.officeLocation}
                    onChange={handleChange}
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  >
                    <option value="">Select location</option>
                    {formData.officeLocation && !stores.locationStore.locations?.some((loc: any) => loc._id === formData.officeLocation && loc.is_active !== false) ? <option value={formData.officeLocation} disabled>Current location unavailable; choose an active office</option> : null}
                    {stores.locationStore.locations?.filter((loc: any) => loc.is_active !== false).map((loc: any) => (
                      <option key={loc._id} value={loc._id}>{loc.name}</option>
                    ))}
                  </AppSelect>
                {errors.officeLocation && <FormErrorMessage>{errors.officeLocation}</FormErrorMessage>}</FormControl>
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4} mt={4}>
                <FormControl isInvalid={!!errors.dateOfBirth} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><Calendar size={14} /><span>Date of Birth</span></HStack>
                  </FormLabel>
                  <Input
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.dateOfBirth && <FormErrorMessage>{errors.dateOfBirth}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.gender} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><User size={14} /><span>Gender</span></HStack>
                  </FormLabel>
                  <AppSelect 
                    name="gender" 
                    value={formData.gender} 
                    onChange={handleChange}
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </AppSelect>
                {errors.gender && <FormErrorMessage>{errors.gender}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.bloodGroup}>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><User size={14} /><span>Blood Group</span></HStack>
                  </FormLabel>
                  <AppSelect 
                    name="bloodGroup" 
                    value={formData.bloodGroup} 
                    onChange={handleChange}
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  >
                    <option value="">Select group</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </AppSelect>
                {errors.bloodGroup && <FormErrorMessage>{errors.bloodGroup}</FormErrorMessage>}</FormControl>
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mt={4}>
                <FormControl isInvalid={!!errors.religion}>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><User size={14} /><span>Religion</span></HStack>
                  </FormLabel>
                  <Input
                    name="religion"
                    value={formData.religion}
                    onChange={handleChange}
                    placeholder="Religion"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.religion && <FormErrorMessage>{errors.religion}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.nationality}>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><User size={14} /><span>Nationality</span></HStack>
                  </FormLabel>
                  <Input
                    name="nationality"
                    value={formData.nationality}
                    onChange={handleChange}
                    placeholder="Nationality"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.nationality && <FormErrorMessage>{errors.nationality}</FormErrorMessage>}</FormControl>
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mt={4}>
                <FormControl isInvalid={!!errors.knownAs} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><User size={14} /><span>Known As</span></HStack>
                  </FormLabel>
                  <Input
                    name="knownAs"
                    value={formData.knownAs}
                    onChange={handleChange}
                    placeholder="Preferred name"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.knownAs && <FormErrorMessage>{errors.knownAs}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.fatherHusbandName} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><Users size={14} /><span>Father/Husband Name</span></HStack>
                  </FormLabel>
                  <Input
                    name="fatherHusbandName"
                    value={formData.fatherHusbandName}
                    onChange={handleChange}
                    placeholder="Father/Husband Name"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.fatherHusbandName && <FormErrorMessage>{errors.fatherHusbandName}</FormErrorMessage>}</FormControl>
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mt={4}>
                <FormControl isInvalid={!!errors.maritalStatus} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <HStack spacing={1.5} display="inline-flex"><Users size={14} /><span>Marital Status</span></HStack>
                  </FormLabel>
                  <AppSelect 
                    name="maritalStatus" 
                    value={formData.maritalStatus} 
                    onChange={handleChange}
                    variant="outline"
                    _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)" }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  >
                    <option value="">Select status</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                    <option value="widowed">Widowed</option>
                    <option value="other">Other</option>
                  </AppSelect>
                {errors.maritalStatus && <FormErrorMessage>{errors.maritalStatus}</FormErrorMessage>}</FormControl>

                {formData.maritalStatus === "married" && (
                  <FormControl isInvalid={!!errors.anniversaryDate} isRequired>
                    <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                      <HStack spacing={1.5} display="inline-flex"><Calendar size={14} /><span>Anniversary Date</span></HStack>
                    </FormLabel>
                    <Input
                      type="date"
                      name="anniversaryDate"
                      value={formData.anniversaryDate}
                      onChange={handleChange}
                      variant="outline"
                      _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)" }}
                      borderRadius="xl"
                      size="lg"
                      fontSize="sm"
                    />
                  {errors.anniversaryDate && <FormErrorMessage>{errors.anniversaryDate}</FormErrorMessage>}</FormControl>
                )}
              </SimpleGrid>
            </Box>

            <Divider borderColor={cardBorder} />

            <Box>
              <Text fontSize="md" fontWeight="800" color={sectionTitleColor} textTransform="uppercase" letterSpacing="widest" mb={4}>
                Contact Information
              </Text>
              <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4}>
                <FormControl isInvalid={!!errors.mobileNumber} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Mobile Number</span>
                  </FormLabel>
                  <Input
                    name="mobileNumber"
                    value={formData.mobileNumber}
                    onChange={handleChange}
                    placeholder="Mobile Number"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.mobileNumber && <FormErrorMessage>{errors.mobileNumber}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.email} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Work Email</span>
                  </FormLabel>
                  <Input
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Work Email"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.email && <FormErrorMessage>{errors.email}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.personalEmail} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Personal Email</span>
                  </FormLabel>
                  <Input
                    name="personalEmail"
                    value={formData.personalEmail}
                    onChange={handleChange}
                    placeholder="Personal Email"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.personalEmail && <FormErrorMessage>{errors.personalEmail}</FormErrorMessage>}</FormControl>
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mt={4}>
                <FormControl isInvalid={!!errors.emergencyContactName} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Emergency Contact Name</span>
                  </FormLabel>
                  <Input
                    name="emergencyContactName"
                    value={formData.emergencyContactName}
                    onChange={handleChange}
                    placeholder="Contact Name"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.emergencyContactName && <FormErrorMessage>{errors.emergencyContactName}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.emergencyContactNumber} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Emergency Contact Number</span>
                  </FormLabel>
                  <Input
                    name="emergencyContactNumber"
                    value={formData.emergencyContactNumber}
                    onChange={handleChange}
                    placeholder="Contact Number"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.emergencyContactNumber && <FormErrorMessage>{errors.emergencyContactNumber}</FormErrorMessage>}</FormControl>
              </SimpleGrid>
            </Box>

            <Divider borderColor={cardBorder} />

            <Box>
              <Text fontSize="md" fontWeight="800" color={sectionTitleColor} textTransform="uppercase" letterSpacing="widest" mb={4}>
                Address
              </Text>
              <SimpleGrid columns={{ base: 1, md: 1 }} spacing={4}>
                <FormControl isInvalid={!!errors.address} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Street Address</span>
                  </FormLabel>
                  <Input
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Address"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.address && <FormErrorMessage>{errors.address}</FormErrorMessage>}</FormControl>
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} spacing={4} mt={4}>
                <FormControl isInvalid={!!errors.city} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>City</span>
                  </FormLabel>
                  <Input
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="City"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.city && <FormErrorMessage>{errors.city}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.state} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>State</span>
                  </FormLabel>
                  <Input
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="State"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.state && <FormErrorMessage>{errors.state}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.country} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Country</span>
                  </FormLabel>
                  <Input
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    placeholder="Country"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.country && <FormErrorMessage>{errors.country}</FormErrorMessage>}</FormControl>
                <FormControl isInvalid={!!errors.postalCode} isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={labelColor} textTransform="uppercase" letterSpacing="wide">
                    <span>Pincode</span>
                  </FormLabel>
                  <Input
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleChange}
                    placeholder="Pincode"
                    variant="outline"
                    _focus={{ borderColor: sectionTitleColor, boxShadow: `0 0 0 1px var(--chakra-colors-blue-400)` }}
                    borderRadius="xl"
                    size="lg"
                    fontSize="sm"
                  />
                {errors.postalCode && <FormErrorMessage>{errors.postalCode}</FormErrorMessage>}</FormControl>
              </SimpleGrid>
            </Box>

          </VStack>
        </Box>

        <Box
          position="sticky"
          bottom={0}
          zIndex={10}
          bg={useColorModeValue("whiteAlpha.900", "rgba(15,23,42,0.92)")}
          backdropFilter="blur(8px)"
          borderTopWidth="1px"
          borderColor={cardBorder}
          px={4}
          py={3}
          borderRadius="xl"
          display="flex"
          justifyContent="flex-end"
          boxShadow="sm"
        >
          <Button 
            colorScheme="blue" 
            type="submit" 
            isLoading={isSaving} 
            w={{ base: "full", sm: "auto" }}
            px={8} 
            borderRadius="full" 
            size="md" 
            fontSize="sm" 
            fontWeight="bold"
            whiteSpace="nowrap"
            boxShadow="0 4px 14px 0 rgba(0, 118, 255, 0.32)"
            _hover={{ transform: "translateY(-1px)", boxShadow: "0 6px 20px rgba(0, 118, 255, 0.23)" }}
            transition="all 0.2s"
          >
            Save Personal Details
          </Button>
        </Box>
      </VStack>
    </Box>
  );
});

export default PersonalDetailsForm;
