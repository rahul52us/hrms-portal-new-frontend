"use client";
import { PrivateImage } from "@/app/component/common/PrivateImage";

import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
  HStack,
  Icon,
  Image,
  SimpleGrid,
  Text,
  VStack,
  useColorModeValue,
  useToast,
} from "@chakra-ui/react";
import { Formik, Form as FormikForm, getIn } from "formik";
import {
  Building2,
  Globe,
  MapPin,
  UserPlus,
  Palette,
} from "lucide-react";
import { useEffect, useState } from "react";
import * as Yup from "yup";

import BrandColorField from "../../../component/common/BrandColorField/BrandColorField";
import CustomInput from "../../../component/config/component/customInput/CustomInput";
import { getApiErrorMessage } from "../../../config/utils/apiError";
import { SITE_URL } from "../../../config/utils/variables";
import { DEFAULT_LEARNER_PRIMARY_COLOR, normalizeHexColor } from "../../../theme/theme";

const SectionCard = ({ title, icon, children }: any) => {
  const cardBg = useColorModeValue("#F8FAFC", "rgba(255, 255, 255, 0.03)");
  const cardBorder = useColorModeValue("#E2E8F0", "rgba(255, 255, 255, 0.09)");
  const iconBg = useColorModeValue("blue.50", "whiteAlpha.100");
  const iconColor = useColorModeValue("blue.600", "blue.300");
  const titleColor = useColorModeValue("#0F172A", "#F8FAFC");

  return (
    <Box
      p={{ base: 4, md: 5 }}
      borderRadius="20px"
      bg={cardBg}
      borderWidth="1px"
      borderColor={cardBorder}
    >
      <Flex align="center" mb={4} gap={2.5}>
        <Flex w="32px" h="32px" borderRadius="10px" bg={iconBg} color={iconColor} align="center" justify="center" flexShrink={0}>
          <Icon as={icon} boxSize={4} />
        </Flex>
        <Text fontSize="xs" fontWeight="800" color={titleColor} textTransform="uppercase" letterSpacing="0.08em">
          {title}
        </Text>
      </Flex>
      <Box>
        {children}
      </Box>
    </Box>
  );
};

/* ================= UTILS ================= */
const slugifyTenant = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

const buildTenantPreview = (slug: string, customDomain?: string) => {
  if (customDomain?.trim()) {
    const normalized = customDomain.trim().replace(/^https?:\/\//, "");
    return `https://${normalized}`;
  }

  const cleanSlug = slugifyTenant(slug || "");
  if (!cleanSlug) {
    return "";
  }

  const fallbackSiteUrl =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "http://localhost:3000";
  const configuredSiteUrl =
    SITE_URL && !/dentalhealth\.com/i.test(SITE_URL) ? SITE_URL : fallbackSiteUrl;

  try {
    const parsed = new URL(configuredSiteUrl);
    const host = parsed.hostname.replace(/^www\./i, "");
    return `${parsed.protocol}//${cleanSlug}.${host}`;
  } catch {
    return `https://${cleanSlug}.localhost`;
  }
};

const getContrastTextColor = (hexColor?: string) => {
  const normalizedColor = normalizeHexColor(hexColor, DEFAULT_LEARNER_PRIMARY_COLOR).replace("#", "");
  const red = Number.parseInt(normalizedColor.slice(0, 2), 16);
  const green = Number.parseInt(normalizedColor.slice(2, 4), 16);
  const blue = Number.parseInt(normalizedColor.slice(4, 6), 16);
  const luminance = (red * 299 + green * 587 + blue * 114) / 1000;

  return luminance >= 150 ? "gray.900" : "white";
};

/* ================= INITIAL ================= */
export const companyInitialValues = {
  _id: "",
  company_name: "",
  companyCode: "",
  companyType: "company",
  tenantSlug: "",
  customDomain: "",
  companyEmail: "",
  mobileNo: "",
  workNo: "",
  webLink: "",
  bio: "",
  primaryThemeColor: DEFAULT_LEARNER_PRIMARY_COLOR,
  verified_email_allowed: false,
  logo: { file: null },
  registeredAddress: {
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  },
  companyAdmin: {
    create: false,
    name: "",
    username: "",
    password: "",
    confirmPassword: "",
    sendInvite: true,
  },
};

const createCompanyFormValues = (company?: any) => ({
  ...companyInitialValues,
  ...company,
  _id: company?._id || "",
  company_name: company?.company_name || "",
  companyCode: company?.companyCode || "",
  companyType: company?.companyType || "company",
  tenantSlug: company?.tenantSlug || "",
  customDomain: company?.customDomain || "",
  companyEmail: company?.companyEmail || "",
  mobileNo: company?.mobileNo || "",
  workNo: company?.workNo || "",
  webLink: company?.webLink || "",
  bio: company?.bio || "",
  primaryThemeColor: normalizeHexColor(
    company?.primaryThemeColor,
    DEFAULT_LEARNER_PRIMARY_COLOR
  ),
  verified_email_allowed: Boolean(company?.verified_email_allowed),
  logo: company?.logo
    ? { ...company.logo, file: null }
    : { file: null },
  registeredAddress: {
    ...companyInitialValues.registeredAddress,
    ...(company?.registeredAddress || {}),
  },
  companyAdmin: {
    ...companyInitialValues.companyAdmin,
    ...(company?.companyAdmin || {}),
  },
});

/* ================= FORM ================= */
const CompanyForm = ({
  onSubmit,
  initialValues,
  children,
  simpleCreate = false,
}: any) => {
  const [preview, setPreview] = useState<string | null>(initialValues?.logo?.url || null);
  const toast = useToast();

  /* ✅ SAFE PREVIEW */
  const handlePreview = (file: any) => {
    if (file && file instanceof File) {
      setPreview(URL.createObjectURL(file));
      return;
    }
    setPreview(null);
  };

  useEffect(() => {
    setPreview(initialValues?.logo?.url || null);
  }, [initialValues?.logo?.url]);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const validationSchema = Yup.object({
    company_name: Yup.string()
      .trim()
      .min(2, "Company name should be at least 2 characters")
      .required("Company name is required"),
    companyCode: Yup.string()
      .trim()
      .uppercase()
      .min(2, "Company code should be at least 2 characters")
      .max(20, "Company code cannot exceed 20 characters")
      .matches(
        /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
        "Use letters, numbers, and single hyphens only"
      )
      .required("Company code is required"),
    tenantSlug: Yup.string()
      .trim()
      .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only")
      .required("Tenant slug is required"),
    customDomain: Yup.string()
      .trim()
      .test(
        "custom-domain",
        "Enter a valid custom domain",
        (value) =>
          !value ||
          /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(value)
      ),
    companyEmail: Yup.string()
      .trim()
      .email("Enter a valid company email address")
      .required("Company email is required"),
    mobileNo: Yup.string()
      .trim()
      .matches(/^[0-9+()\-\s]{7,20}$/, "Enter a valid primary phone number")
      .required("Primary phone number is required"),
    webLink: Yup.string()
      .trim()
      .test(
        "website-url",
        "Enter a valid website URL",
        (value) => !value || Yup.string().url().isValidSync(value)
      ),
    bio: simpleCreate
      ? Yup.string().trim().optional()
      : Yup.string()
          .trim()
          .min(10, "Company description should be at least 10 characters")
          .required("Company description is required"),
    primaryThemeColor: Yup.string()
      .matches(/^#(?:[0-9A-Fa-f]{3}){1,2}$/, "Enter a valid hex color")
      .required("Primary theme color is required"),
    registeredAddress: Yup.object({
      addressLine1: Yup.string().trim().max(200, "Address line 1 cannot exceed 200 characters"),
      addressLine2: Yup.string().trim().max(200, "Address line 2 cannot exceed 200 characters"),
      city: Yup.string().trim().max(100, "City cannot exceed 100 characters"),
      state: Yup.string().trim().max(100, "State cannot exceed 100 characters"),
      postalCode: Yup.string().trim().max(20, "Postal code cannot exceed 20 characters"),
      country: Yup.string().trim().max(100, "Country cannot exceed 100 characters"),
    }),
    companyAdmin: Yup.object({
      create: Yup.boolean(),
      name: Yup.string().when("create", {
        is: true,
        then: (schema) => schema.trim().required("Company admin name is required"),
        otherwise: (schema) => schema.trim().optional(),
      }),
      username: Yup.string().when("create", {
        is: true,
        then: (schema) =>
          schema.trim().email("Enter a valid company admin email").required("Company admin email is required"),
        otherwise: (schema) => schema.trim().optional(),
      }),
      password: Yup.string()
        .trim()
        .test(
          "password-strength",
          "Password must be 8+ characters with uppercase, lowercase, and a number",
          (value) => !value || /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/.test(value)
        ),
      confirmPassword: Yup.string().test(
        "password-match",
        "Passwords do not match",
        function (value) {
          const password = this.parent?.password;
          return !password || value === password;
        }
      ),
      sendInvite: Yup.boolean(),
    }).test(
      "password-or-invite",
      "Enter a password or keep setup invite enabled",
      (value) => !value?.create || Boolean(value?.password) || value?.sendInvite !== false
    ),
  });

  return (
    <Formik
      initialValues={{
        ...createCompanyFormValues(initialValues),
        companyAdmin: {
          ...companyInitialValues.companyAdmin,
          ...(initialValues?.companyAdmin || {}),
          create: simpleCreate && !initialValues?._id,
        },
      }}
      enableReinitialize
      validationSchema={validationSchema}
      onSubmit={async (values, helpers) => {
        try {
          const normalizedValues = simpleCreate
            ? {
                ...values,
                customDomain: "",
                webLink: "",
                bio: String(values.bio || "").trim() || `${values.company_name} HRMS workspace`,
                primaryThemeColor: normalizeHexColor(values.primaryThemeColor, DEFAULT_LEARNER_PRIMARY_COLOR),
                verified_email_allowed: false,
                companyAdmin: values.companyAdmin?.create
                  ? {
                      create: true,
                      name: String(values.companyAdmin?.name || "").trim(),
                      username: String(values.companyAdmin?.username || "").trim().toLowerCase(),
                      password: String(values.companyAdmin?.password || ""),
                      sendInvite: values.companyAdmin?.password
                        ? false
                        : values.companyAdmin?.sendInvite !== false,
                    }
                  : { create: false },
              }
            : values;
          await onSubmit(normalizedValues);
        } catch (error: any) {
          toast({
            title: "Unable to save company",
            description: getApiErrorMessage(error, "Please review the company details and try again."),
            status: "error",
            duration: 5000,
            isClosable: true,
            position: "top-right",
          });
          helpers.setSubmitting(false);
        }
      }}
    >
      {({
        values,
        errors,
        touched,
        submitCount,
        handleBlur,
        handleChange,
        setFieldValue,
        submitForm,
      }: any) => {
        const slug = slugifyTenant(values.tenantSlug || values.company_name || "");
        const previewUrl = buildTenantPreview(slug, values.customDomain);
        const resolvedThemeColor = normalizeHexColor(
          values.primaryThemeColor,
          DEFAULT_LEARNER_PRIMARY_COLOR
        );
        const previewTextColor = getContrastTextColor(resolvedThemeColor);

        const fieldError = (path: string) => getIn(errors, path);
        const showFieldError = (path: string) =>
          Boolean(fieldError(path) && (getIn(touched, path) || submitCount > 0));

        const handleValidatedSubmit = async (event: any) => {
          event.preventDefault();
          await submitForm();
        };

        return (
          <FormikForm id="company-form" onSubmit={handleValidatedSubmit}>
            <Flex direction="column" gap={6} pb={8}>

              {/* TENANT */}
              <SectionCard title={simpleCreate ? "Company Basics" : "Tenant Configuration"} icon={Globe} color="purple">
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  <CustomInput
                    label="Company Name"
                    name="company_name"
                    placeholder="Enter company name"
                    value={values.company_name}
                    onBlur={handleBlur}
                    onChange={(e: any) => {
                      handleChange(e);
                      if (!values.tenantSlug)
                        setFieldValue("tenantSlug", slugifyTenant(e.target.value));
                    }}
                    error={fieldError("company_name")}
                    showError={showFieldError("company_name")}
                  />
                  <CustomInput
                    label="Company Code"
                    name="companyCode"
                    placeholder="Enter company code"
                    value={values.companyCode}
                    onBlur={handleBlur}
                    onChange={(event: any) =>
                      setFieldValue(
                        "companyCode",
                        String(event.target.value || "").toUpperCase()
                      )
                    }
                    disabled={Boolean(values._id)}
                    readOnly={Boolean(values._id)}
                    error={fieldError("companyCode")}
                    showError={showFieldError("companyCode")}
                  />
                  <CustomInput
                    label="Tenant Slug"
                    name="tenantSlug"
                    placeholder="Enter tenant slug"
                    value={values.tenantSlug}
                    onBlur={handleBlur}
                    onChange={(e: any) =>
                      setFieldValue("tenantSlug", slugifyTenant(e.target.value))
                    }
                    error={fieldError("tenantSlug")}
                    showError={showFieldError("tenantSlug")}
                  />
                  {!simpleCreate && (
                    <>
                      <CustomInput
                        label="Custom Domain"
                        name="customDomain"
                        placeholder="portal.example.com"
                        value={values.customDomain}
                        onBlur={handleBlur}
                        onChange={handleChange}
                        error={fieldError("customDomain")}
                        showError={showFieldError("customDomain")}
                      />
                    </>
                  )}
                </SimpleGrid>

                <Flex mt={4} gap={2} align={{ base: "flex-start", sm: "center" }} direction={{ base: "column", sm: "row" }} minW={0}>
                  <Text fontSize="xs" fontWeight="700" color="gray.500" textTransform="uppercase" letterSpacing="wider" flexShrink={0}>
                    URL Preview:
                  </Text>
                  <Badge
                    colorScheme={previewUrl ? "purple" : "gray"}
                    textTransform="none"
                    px={2.5}
                    py={1}
                    borderRadius="md"
                    fontSize="xs"
                    whiteSpace="normal"
                    wordBreak="break-all"
                    maxW="full"
                  >
                    {previewUrl || "Enter a tenant slug to preview the workspace URL"}
                  </Badge>
                </Flex>
              </SectionCard>
              <SectionCard title="Company Branding" icon={Palette} color="blue">
                <BrandColorField
                  value={resolvedThemeColor}
                  onChange={(nextColor) => setFieldValue("primaryThemeColor", nextColor)}
                  helperText="This color will be used for employee-facing company pages and future HRMS branding."
                  error={fieldError("primaryThemeColor")}
                  showError={showFieldError("primaryThemeColor")}
                />

                <HStack mt={4} spacing={3} flexWrap="wrap">
                  <Text fontSize="sm">Preview:</Text>
                  <Badge
                    px={4}
                    py={2}
                    borderRadius="full"
                    bg={resolvedThemeColor}
                    color={previewTextColor}
                    textTransform="none"
                  >
                    HRMS Portal
                  </Badge>
                  <Badge
                    px={3}
                    py={2}
                    borderRadius="full"
                    variant="outline"
                    borderColor={resolvedThemeColor}
                    color={resolvedThemeColor}
                  >
                    {resolvedThemeColor}
                  </Badge>
                </HStack>
              </SectionCard>

              {/* PROFILE */}
              <SectionCard title={simpleCreate ? "Contact & Logo" : "Company Profile"} icon={Building2} color="blue">
                {preview ? (
                  <Flex direction="column" gap={3}>
                    <Box
                      w="120px"
                      h="120px"
                      borderRadius="lg"
                      overflow="hidden"
                      border="1px solid"
                      bg="white"
                    >
                      <PrivateImage
                        src={preview}
                        alt={`${values.company_name || "Company"} logo`}
                        w="100%"
                        h="100%"
                        objectFit="contain"
                      />
                    </Box>

                    <Button
                      size="sm"
                      colorScheme="red"
                      variant="outline"
                      onClick={() => {
                        setFieldValue("logo", { file: null, url: "" });
                        setPreview(null);
                      }}
                    >
                      Remove Logo
                    </Button>
                  </Flex>
                ) : (
                  <CustomInput
                    type="file-drag"
                    name="logo"
                    accept="image/png,image/jpeg"
                    onChange={(e: any) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (!["image/png", "image/jpeg"].includes(file.type)) {
                        toast({
                          title: "Unsupported logo format",
                          description: "Choose a PNG or JPEG image.",
                          status: "error",
                          position: "top-right",
                        });
                        return;
                      }
                      if (file.size > 2_000_000) {
                        toast({
                          title: "Logo is too large",
                          description: "Choose an image up to 2 MB.",
                          status: "error",
                          position: "top-right",
                        });
                        return;
                      }
                      handlePreview(file);
                      setFieldValue("logo", { file });
                    }}
                  />
                )}

                <Text mt={2} fontSize="xs" color="gray.500">
                  PNG or JPEG. This logo is used on newly issued payslips.
                </Text>

                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mt={4}>
                  <CustomInput
                    label="Company Email"
                    name="companyEmail"
                    placeholder="Enter email address"
                    value={values.companyEmail}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    error={fieldError("companyEmail")}
                    showError={showFieldError("companyEmail")}
                  />
                  <CustomInput
                    label="Primary Phone"
                    name="mobileNo"
                    placeholder="Enter mobile number"
                    value={values.mobileNo}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    error={fieldError("mobileNo")}
                    showError={showFieldError("mobileNo")}
                  />
                  {!simpleCreate && (
                    <CustomInput
                      label="Website"
                      name="webLink"
                      placeholder="https://example.com"
                      value={values.webLink}
                      onBlur={handleBlur}
                      onChange={handleChange}
                      error={fieldError("webLink")}
                      showError={showFieldError("webLink")}
                    />
                  )}
                </SimpleGrid>

                {!simpleCreate && (
                  <>
                    <Box mt={4}>
                      <Checkbox
                        isChecked={Boolean(values.verified_email_allowed)}
                        onChange={(e) =>
                          setFieldValue("verified_email_allowed", e.target.checked)
                        }
                      >
                        Require email verification before activating users
                      </Checkbox>
                    </Box>

                    <Box mt={4}>
                      <CustomInput
                        label="Description"
                        name="bio"
                        type="textarea"
                        placeholder="Enter company description"
                        value={values.bio}
                        onBlur={handleBlur}
                        onChange={handleChange}
                        error={fieldError("bio")}
                        showError={showFieldError("bio")}
                      />
                    </Box>
                  </>
                )}
              </SectionCard>

              <SectionCard title="Registered Address" icon={MapPin} color="green">
                <Text mb={4} fontSize="sm" color="gray.500">
                  Legal company address shown on newly issued payslips.
                </Text>
                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  <Box gridColumn={{ md: "span 2" }}>
                    <CustomInput
                      label="Address Line 1"
                      name="registeredAddress.addressLine1"
                      placeholder="Building, street, or area"
                      value={values.registeredAddress?.addressLine1 || ""}
                      onBlur={handleBlur}
                      onChange={handleChange}
                      error={fieldError("registeredAddress.addressLine1")}
                      showError={showFieldError("registeredAddress.addressLine1")}
                    />
                  </Box>
                  <Box gridColumn={{ md: "span 2" }}>
                    <CustomInput
                      label="Address Line 2"
                      name="registeredAddress.addressLine2"
                      placeholder="Suite, floor, or landmark (optional)"
                      value={values.registeredAddress?.addressLine2 || ""}
                      onBlur={handleBlur}
                      onChange={handleChange}
                      error={fieldError("registeredAddress.addressLine2")}
                      showError={showFieldError("registeredAddress.addressLine2")}
                    />
                  </Box>
                  <CustomInput
                    label="City"
                    name="registeredAddress.city"
                    placeholder="Enter city"
                    value={values.registeredAddress?.city || ""}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    error={fieldError("registeredAddress.city")}
                    showError={showFieldError("registeredAddress.city")}
                  />
                  <CustomInput
                    label="State / Province"
                    name="registeredAddress.state"
                    placeholder="Enter state or province"
                    value={values.registeredAddress?.state || ""}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    error={fieldError("registeredAddress.state")}
                    showError={showFieldError("registeredAddress.state")}
                  />
                  <CustomInput
                    label="Postal Code"
                    name="registeredAddress.postalCode"
                    placeholder="Enter postal code"
                    value={values.registeredAddress?.postalCode || ""}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    error={fieldError("registeredAddress.postalCode")}
                    showError={showFieldError("registeredAddress.postalCode")}
                  />
                  <CustomInput
                    label="Country"
                    name="registeredAddress.country"
                    placeholder="Enter country"
                    value={values.registeredAddress?.country || ""}
                    onBlur={handleBlur}
                    onChange={handleChange}
                    error={fieldError("registeredAddress.country")}
                    showError={showFieldError("registeredAddress.country")}
                  />
                </SimpleGrid>
              </SectionCard>

              {simpleCreate && (
                <SectionCard title="Company Admin" icon={UserPlus} color="green">
                  <VStack align="stretch" spacing={4}>
                    <Checkbox
                      isChecked={Boolean(values.companyAdmin?.create)}
                      onChange={(event) =>
                        setFieldValue("companyAdmin.create", event.target.checked)
                      }
                    >
                      Create company admin with this company
                    </Checkbox>

                    {values.companyAdmin?.create ? (
                      <>
                        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                          <CustomInput
                            label="Admin Name"
                            name="companyAdmin.name"
                            placeholder="Enter admin full name"
                            value={values.companyAdmin?.name || ""}
                            onBlur={handleBlur}
                            onChange={(event: any) =>
                              setFieldValue("companyAdmin.name", event.target.value)
                            }
                            error={fieldError("companyAdmin.name")}
                            showError={showFieldError("companyAdmin.name")}
                          />
                          <CustomInput
                            label="Admin Email"
                            name="companyAdmin.username"
                            placeholder="admin@company.com"
                            value={values.companyAdmin?.username || ""}
                            onBlur={handleBlur}
                            onChange={(event: any) =>
                              setFieldValue("companyAdmin.username", event.target.value)
                            }
                            error={fieldError("companyAdmin.username")}
                            showError={showFieldError("companyAdmin.username")}
                          />
                          <CustomInput
                            label="Initial Password (Optional)"
                            name="companyAdmin.password"
                            type="password"
                            placeholder="Leave blank to send setup link"
                            value={values.companyAdmin?.password || ""}
                            onBlur={handleBlur}
                            onChange={(event: any) => {
                              setFieldValue("companyAdmin.password", event.target.value);
                              if (event.target.value) {
                                setFieldValue("companyAdmin.sendInvite", false);
                              }
                            }}
                            error={fieldError("companyAdmin.password")}
                            showError={showFieldError("companyAdmin.password")}
                          />
                          <CustomInput
                            label="Confirm Password"
                            name="companyAdmin.confirmPassword"
                            type="password"
                            placeholder="Confirm optional password"
                            value={values.companyAdmin?.confirmPassword || ""}
                            onBlur={handleBlur}
                            onChange={(event: any) =>
                              setFieldValue("companyAdmin.confirmPassword", event.target.value)
                            }
                            error={fieldError("companyAdmin.confirmPassword")}
                            showError={showFieldError("companyAdmin.confirmPassword")}
                          />
                        </SimpleGrid>

                        <Checkbox
                          isChecked={values.companyAdmin?.sendInvite !== false}
                          isDisabled={Boolean(values.companyAdmin?.password)}
                          onChange={(event) =>
                            setFieldValue("companyAdmin.sendInvite", event.target.checked)
                          }
                        >
                          Send setup invite email when no password is provided
                        </Checkbox>

                        {typeof fieldError("companyAdmin") === "string" && submitCount > 0 ? (
                          <Text color="red.500" fontSize="sm">
                            {fieldError("companyAdmin")}
                          </Text>
                        ) : null}
                      </>
                    ) : (
                      <Text fontSize="sm" color="gray.500">
                        You can add a company admin later from the company workspace.
                      </Text>
                    )}
                  </VStack>
                </SectionCard>
              )}

              {children}

            </Flex>
          </FormikForm>
        );
      }}
    </Formik>
  );
};

export default CompanyForm;
export { createCompanyFormValues };
