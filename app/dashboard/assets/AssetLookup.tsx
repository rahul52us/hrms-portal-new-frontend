"use client";
import { Text } from "@chakra-ui/react";
import { useState } from "react";
import AsyncSelect from "react-select/async";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import { assetGet, Option, Page } from "./assetApi";

/** Keep lookups bounded and server-searched, including companies with large employee/location lists. */
export default function AssetLookup({ kind, inputId, value, onChange, disabled }: { kind: "employees" | "locations"; inputId: string; value: Option | null; onChange: (value: Option | null) => void; disabled?: boolean }) {
  const t = useWorkspaceV2Tokens();
  const [error, setError] = useState("");
  const options = async (search: string) => {
    try {
      const result = await assetGet<Page<{ _id: string; name: string; code: string }>>(`/${kind}`, { search: search.trim() || undefined, limit: 20 });
      setError(""); return result.data.map((row) => ({ value: row._id, label: `${row.name}${row.code ? ` (${row.code})` : ""}` }));
    } catch (err) { setError(getApiErrorMessage(err)); return []; }
  };
  return <><AsyncSelect inputId={inputId} isClearable isDisabled={disabled} defaultOptions loadOptions={options} value={value} onChange={onChange} placeholder={kind === "employees" ? "Search employee name or code" : "Select inventory location"} noOptionsMessage={() => error ? "Unable to load options" : "No matches found"} menuPortalTarget={typeof document !== "undefined" ? document.body : undefined} styles={{
    menuPortal: (base) => ({ ...base, zIndex: 2000 }),
    control: (base, state) => ({ ...base, minHeight: "34px", height: "34px", borderRadius: kind === "locations" ? "9999px" : "12px", backgroundColor: t.elevatedBg, borderColor: state.isFocused ? t.accentHex : t.borderColor, color: t.headingColor, boxShadow: "none", fontSize: "0.875rem", "&:hover": { borderColor: t.accentHex } }),
    valueContainer: (base) => ({ ...base, paddingTop: 0, paddingBottom: 0 }),
    menu: (base) => ({ ...base, backgroundColor: t.surfaceBg, border: `1px solid ${t.borderColor}`, borderRadius: "12px", overflow: "hidden", zIndex: 2000 }),
    option: (base, state) => ({ ...base, backgroundColor: state.isSelected ? t.pillBg : state.isFocused ? t.hoverSurfaceBg : "transparent", color: state.isSelected ? t.pillColor : t.headingColor, fontSize: "0.875rem", cursor: "pointer" }),
    singleValue: (base) => ({ ...base, color: t.headingColor }),
    input: (base) => ({ ...base, color: t.headingColor, margin: 0, paddingTop: 0, paddingBottom: 0 }),
    placeholder: (base) => ({ ...base, color: t.mutedColor, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }),
    dropdownIndicator: (base) => ({ ...base, color: t.mutedColor, paddingTop: "4px", paddingBottom: "4px" }),
    clearIndicator: (base) => ({ ...base, color: t.mutedColor, paddingTop: "4px", paddingBottom: "4px" }),
    indicatorSeparator: () => ({ display: "none" }),
  }} />{error && <Text role="alert" color="red.500" fontSize="xs" mt={1}>{error}</Text>}</>;
}
