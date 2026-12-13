"use client";
import { Text } from "@chakra-ui/react";
import axios from "axios";
import { useState } from "react";
import AsyncSelect from "react-select/async";
import { useWorkspaceV2Tokens } from "@/app/component/common/WorkspaceV2Primitives";
import { assetFailure, AssetCategory, Option, Page } from "./assetApi";

/** Shared bounded lookup; template designers can use it without gaining company inventory access. */
export default function AssetCategorySelect({ inputId, value, onChange, disabled, includeArchived = false, clearable = false, scope = "assets" }: { inputId: string; value: Option | null; onChange: (value: Option | null) => void; disabled?: boolean; includeArchived?: boolean; clearable?: boolean; scope?: "assets" | "onboarding" }) {
  const t = useWorkspaceV2Tokens();
  const [error, setError] = useState("");
  const load = async (search: string) => {
    try {
      const response = await axios.get<Page<AssetCategory>>(scope === "assets" ? "/assets/categories" : "/onboarding/asset-categories", { params: { search: search.trim() || undefined, state: includeArchived ? "all" : "active", limit: 20 } });
      setError(""); return response.data.data.map((row) => ({ value: row.code, label: `${row.name}${row.state === "archived" ? " (archived)" : ""}` }));
    } catch (err) { setError(assetFailure(err)); return []; }
  };
  return <><AsyncSelect inputId={inputId} value={value} onChange={onChange} isDisabled={disabled} isClearable={clearable} defaultOptions loadOptions={load} placeholder={clearable ? "All categories" : "Choose a category"} noOptionsMessage={() => error ? "Unable to load categories" : "No matching categories"} menuPortalTarget={typeof document !== "undefined" ? document.body : undefined} styles={{
    menuPortal: (base) => ({ ...base, zIndex: 2000 }),
    control: (base, state) => ({ ...base, minHeight: "34px", height: "34px", borderRadius: clearable ? "9999px" : "12px", backgroundColor: t.elevatedBg, borderColor: state.isFocused ? t.accentHex : t.borderColor, color: t.headingColor, boxShadow: "none", fontSize: "0.875rem", "&:hover": { borderColor: t.accentHex } }),
    valueContainer: (base) => ({ ...base, paddingTop: 0, paddingBottom: 0 }),
    menu: (base) => ({ ...base, backgroundColor: t.surfaceBg, border: `1px solid ${t.borderColor}`, borderRadius: "12px", overflow: "hidden", zIndex: 2000 }),
    option: (base, state) => ({ ...base, backgroundColor: state.isSelected ? t.pillBg : state.isFocused ? t.hoverSurfaceBg : "transparent", color: state.isSelected ? t.pillColor : t.headingColor, fontSize: "0.875rem", cursor: "pointer" }),
    singleValue: (base) => ({ ...base, color: t.headingColor }),
    input: (base) => ({ ...base, color: t.headingColor, margin: 0, paddingTop: 0, paddingBottom: 0 }),
    placeholder: (base) => ({ ...base, color: t.mutedColor, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }),
    dropdownIndicator: (base) => ({ ...base, color: t.mutedColor, paddingTop: "4px", paddingBottom: "4px" }),
    clearIndicator: (base) => ({ ...base, color: t.mutedColor, paddingTop: "4px", paddingBottom: "4px" }),
    indicatorSeparator: () => ({ display: "none" }),
  }} />{error && <Text role="alert" color="red.500" mt={1} fontSize="xs">{error}</Text>}</>;
}
