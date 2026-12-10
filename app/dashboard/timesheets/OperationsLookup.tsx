"use client";
import { Box, Button, Text, useColorModeValue, useTheme } from "@chakra-ui/react";
import Select from "react-select";
import { useEffect, useState } from "react";
import { Choice, operationsLookup } from "./timesheetOperationsApi";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";

const PLURAL_LABELS: Record<string, string> = {
  department: "All departments",
  team: "All teams",
  location: "All locations",
  employee: "All employees",
  manager: "All reporting managers",
  project: "All projects",
  work_type: "All work types",
};

export default function OperationsLookup({
  kind,
  label,
  params,
  value,
  onChange,
  disabled = false,
}: {
  kind: string;
  label: string;
  params: Record<string, any>;
  value: Choice | null;
  onChange: (value: Choice | null) => void;
  disabled?: boolean;
}) {
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [opened, setOpened] = useState(false),
    [retry, setRetry] = useState(0);
  const [choices, setChoices] = useState<Choice[]>([]),
    [more, setMore] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const key = JSON.stringify(params);

  const theme = useTheme();
  const brandScale = (theme.colors?.brand || {}) as Record<number, string>;
  const brandPrimary = brandScale[500] || "#3182CE";
  const brandSoft = brandScale[50] || "#EBF8FF";

  const t = useWorkspaceV2Tokens();
  const controlBg = useColorModeValue("#FFFFFF", "#0F172A");
  const controlDisabledBg = useColorModeValue("#F7FAFC", "#0B1220");
  const controlBorder = useColorModeValue("#E2E8F0", "rgba(255, 255, 255, 0.14)");
  const controlHoverBorder = useColorModeValue("#CBD5E0", "rgba(255, 255, 255, 0.28)");
  const textColor = t.headingColor;
  const placeholderColor = t.mutedColor;
  const menuBg = t.surfaceBg;
  const menuOptionHover = t.hoverSurfaceBg;
  const menuOptionSelected = useColorModeValue(brandPrimary, brandPrimary);

  useEffect(() => {
    if (search === query) return;
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
      setChoices([]);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, query]);

  useEffect(() => {
    setPage(1);
    setChoices([]);
    setSearch("");
    setQuery("");
    setOpened(false);
  }, [key, kind]);

  useEffect(() => {
    if (!opened || disabled) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    operationsLookup(kind, { ...JSON.parse(key), search: query, page }, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setChoices((old) =>
            page === 1
              ? result.data
              : [...old, ...result.data.filter((next) => !old.some((o) => o._id === next._id))]
          );
          setMore(result.pagination.hasMore);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(err?.response?.data?.message || "Could not load choices");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [key, kind, query, page, opened, disabled, retry]);

  return (
    <Box minW={0}>
      <Select
        inputId={`timesheet-filter-${kind}`}
        instanceId={`timesheet-filter-${kind}`}
        aria-label={label}
        options={choices}
        value={value}
        onChange={onChange}
        getOptionValue={(item) => item._id}
        getOptionLabel={(item) => `${item.name}${item.code ? ` (${item.code})` : ""}`}
        filterOption={null}
        isClearable
        isDisabled={disabled}
        isLoading={loading}
        placeholder={PLURAL_LABELS[kind] || `All ${label.toLowerCase()}`}
        onMenuOpen={() => setOpened(true)}
        onInputChange={(value, meta) => {
          if (meta.action === "input-change") setSearch(value);
        }}
        onMenuScrollToBottom={() => {
          if (more && !loading) setPage((p) => p + 1);
        }}
        menuPlacement="auto"
        menuPortalTarget={typeof document !== "undefined" ? document.body : undefined}
        maxMenuHeight={200}
        styles={{
          control: (base, state) => ({
            ...base,
            minHeight: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: disabled ? controlDisabledBg : controlBg,
            borderColor: state.isFocused ? brandPrimary : controlBorder,
            boxShadow: state.isFocused ? `0 0 0 1px ${brandPrimary}` : "none",
            fontSize: "0.875rem",
            "&:hover": {
              borderColor: state.isFocused ? brandPrimary : controlHoverBorder,
            },
          }),
          valueContainer: (base) => ({
            ...base,
            padding: "0 10px",
            flexWrap: "nowrap",
            overflow: "hidden",
          }),
          placeholder: (base) => ({
            ...base,
            color: placeholderColor,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            maxWidth: "100%",
          }),
          singleValue: (base) => ({
            ...base,
            color: textColor,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }),
          input: (base) => ({
            ...base,
            color: textColor,
            margin: 0,
            padding: 0,
          }),
          indicatorSeparator: () => ({ display: "none" }),
          dropdownIndicator: (base) => ({
            ...base,
            padding: "0 8px",
            color: placeholderColor,
          }),
          clearIndicator: (base) => ({
            ...base,
            padding: "0 4px",
            color: placeholderColor,
          }),
          menuPortal: (base) => ({ ...base, zIndex: 2000 }),
          menu: (base) => ({
            ...base,
            backgroundColor: menuBg,
            borderRadius: 12,
            border: `1px solid ${controlBorder}`,
            boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
            overflow: "hidden",
            zIndex: 2000,
          }),
          option: (base, state) => ({
            ...base,
            fontSize: "0.875rem",
            backgroundColor: state.isSelected
              ? menuOptionSelected
              : state.isFocused
                ? menuOptionHover
                : "transparent",
            color: state.isSelected ? "#FFFFFF" : textColor,
          }),
        }}
      />
      {error ? (
        <Text fontSize="xs" color="red.500" mt={1}>
          {error}{" "}
          <Button type="button" size="xs" variant="link" onClick={() => setRetry((r) => r + 1)}>
            Retry
          </Button>
        </Text>
      ) : null}
    </Box>
  );
}
