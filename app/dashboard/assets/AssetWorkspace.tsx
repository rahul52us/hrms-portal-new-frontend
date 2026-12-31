"use client";
import { Alert, AlertIcon, Box, Button, Checkbox, Flex, HStack, IconButton, Input, InputGroup, InputLeftElement, Menu, MenuButton, MenuDivider, MenuItem, MenuList, Select, Skeleton, Stack, Tab, TabList, TabPanel, TabPanels, Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr, Tabs, Badge } from "@chakra-ui/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FiBox, FiDownload, FiLayers, FiList, FiMaximize, FiMoreVertical, FiPlus, FiPrinter, FiRefreshCw, FiSearch, FiSliders, FiUpload } from "react-icons/fi";
import stores from "@/app/store/stores";
import PermissionGate from "@/app/component/common/PermissionGate";
import Pagination from "@/app/component/common/pagination/Pagination";
import { useWorkspaceV2Tokens, V2PageHeader } from "@/app/component/common/WorkspaceV2Primitives";
import { getApiErrorMessage } from "@/app/config/utils/apiError";
import AssetDrawer from "./AssetDrawer";
import AssetAssignmentDrawer from "./AssetAssignmentDrawer";
import AssetLookup from "./AssetLookup";
import AssetIncidentsList from "./AssetIncidentsList";
import AssetIncidentDrawer from "./AssetIncidentDrawer";
import AssetServiceDrawer from "./AssetServiceDrawer";
import AssetServicesList from "./AssetServicesList";
import AssetWriteOffList from "./AssetWriteOffList";
import AssetWriteOffDrawer from "./AssetWriteOffDrawer";
import AssetClearanceList from "./AssetClearanceList";
import AssetClearanceCreate from "./AssetClearanceCreate";
import AssetClearanceDrawer from "./AssetClearanceDrawer";
import AssetImportDrawer from "./AssetImportDrawer";
import AssetCategoriesDrawer from "./AssetCategoriesDrawer";
import AssetCategorySelect from "./AssetCategorySelect";
import AssetLabelsDrawer from "./AssetLabelsDrawer";
import AssetScanDrawer from "./AssetScanDrawer";
import AssetExportsDrawer from "./AssetExportsDrawer";
import AssetDisposalDrawer from "./AssetDisposalDrawer";
import { AssetDisposalsList, AssetPurchasesList } from "./AssetLifecycleLists";
import { assetDownload, assetFailure, assetGet, AssetLabelSelection, AssetRecord, Assignment, categoryLabel, dateTime, emptyPage, Option, Page, statusLabel } from "./assetApi";

function Inventory({ canManage, canImport, canExport, onOpen, onImport, onCategories, reload }: { canManage: boolean; canImport: boolean; canExport: boolean; onOpen: (id?: string) => void; onImport: () => void; onCategories: () => void; reload: number }) {
  const t = useWorkspaceV2Tokens();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [rows, setRows] = useState<Page<AssetRecord>>({ data: [], pagination: emptyPage }), [search, setSearch] = useState(""), [query, setQuery] = useState(""), [status, setStatus] = useState("all"), [category, setCategory] = useState<Option | null>(null), [location, setLocation] = useState<Option | null>(null), [page, setPage] = useState(1), [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [exporting, setExporting] = useState(false), [downloadError, setDownloadError] = useState("");
  const [selection, setSelection] = useState<Record<string, AssetLabelSelection>>({}), [labels, setLabels] = useState<AssetLabelSelection[] | null>(null), [scanning, setScanning] = useState(false);
  const [exportsView, setExportsView] = useState<{ create: boolean } | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const activeFilterCount = (status !== "all" ? 1 : 0) + (category ? 1 : 0) + (location ? 1 : 0);
  useEffect(() => { setSelection({}); }, [query, status, category?.value, location?.value]);
  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [search]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError("");
    assetGet<Page<AssetRecord>>("/inventory", { page, limit: 20, search: query || undefined, status, category: category?.value || "all", officeLocation: location?.value || undefined }, controller.signal).then((response) => { if (!controller.signal.aborted) setRows(response); }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, query, status, category?.value, location?.value, reload]);
  const download = async (format: string) => { if (exporting) return; setExporting(true); setDownloadError(""); try { await assetDownload("/inventory/export", `asset-inventory.${format}`, { format, search: query || undefined, status, category: category?.value || "all", officeLocation: location?.value || undefined }); } catch (err) { setDownloadError(assetFailure(err)); } finally { setExporting(false); } };
  const select = (units: AssetRecord[], checked: boolean) => setSelection((current) => {
    const next = { ...current };
    for (const unit of units) { if (!checked) delete next[unit._id]; else if (next[unit._id] || Object.keys(next).length < 100) next[unit._id] = { _id: unit._id, tag: unit.tag, name: unit.name }; }
    return next;
  });
  const selectedCount = Object.keys(selection).length, visibleSelected = rows.data.filter(unit => Boolean(selection[unit._id])).length;
  return <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0}>
    <Box p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor}>
      <Flex justify="space-between" align={{ base: "stretch", lg: "center" }} direction={{ base: "column", lg: "row" }} gap={2.5} mb={3}>
        <Flex justify="space-between" align="center" gap={2} flexWrap="wrap">
          <HStack spacing={2} flexWrap="wrap" minW={0}>
            <Text fontSize="sm" fontWeight="700" color={t.headingColor}>{rows.pagination.total} matching assets</Text>
            {selectedCount > 0 && (
              <HStack spacing={1.5} px={2.5} py={0.5} borderRadius="full" bg={t.subtleSurfaceBg} borderWidth="1px" borderColor={t.borderColor}>
                <Text fontSize="xs" fontWeight="600" color={t.accentHex}>{selectedCount}/100 selected</Text>
                <Button size="xs" variant="ghost" borderRadius="full" onClick={() => setSelection({})}>Clear</Button>
              </HStack>
            )}
          </HStack>
          {canManage && (
            <Button
              display={{ base: "inline-flex", md: "none" }}
              size="sm"
              h="34px"
              px={3.5}
              borderRadius="full"
              bg={t.accentHex}
              color="white"
              _hover={{ opacity: 0.92 }}
              leftIcon={<FiPlus />}
              flexShrink={0}
              onClick={() => onOpen()}
            >
              Add asset
            </Button>
          )}
        </Flex>
        <Flex gap={2} flexWrap="wrap" display={{ base: "none", md: "flex" }} align="center">
          <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5}>
            <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
            <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
          </HStack>
          <Button size="sm" h="34px" variant="outline" borderRadius="full" borderColor={t.borderColor} leftIcon={<FiMaximize />} onClick={() => setScanning(true)}>Scan asset</Button>
          <Menu placement="bottom-end" isLazy>
            <MenuButton
              as={Button}
              size="sm"
              h="34px"
              variant="outline"
              borderRadius="full"
              borderColor={t.borderColor}
              leftIcon={<FiMoreVertical />}
              isLoading={exporting}
            >
              More actions
            </MenuButton>
            <MenuList borderRadius="14px" borderColor={t.borderColor} fontSize="sm" zIndex={1400}>
              {canExport && (
                <MenuItem icon={<FiPrinter />} isDisabled={!selectedCount || loading || search.trim() !== query || Boolean(error)} onClick={() => setLabels(Object.values(selection))}>
                  Print labels{selectedCount ? ` (${selectedCount})` : ""}
                </MenuItem>
              )}
              {canExport && (
                <>
                  <MenuItem icon={<FiDownload />} isDisabled={loading || exporting || Boolean(error) || search.trim() !== query} onClick={() => void download("xlsx")}>
                    Export Excel (.xlsx)
                  </MenuItem>
                  <MenuItem icon={<FiDownload />} isDisabled={loading || exporting || Boolean(error) || search.trim() !== query} onClick={() => void download("csv")}>
                    Export CSV (.csv)
                  </MenuItem>
                  <MenuItem icon={<FiDownload />} onClick={() => setExportsView({ create: true })}>
                    Background CSV export
                  </MenuItem>
                  <MenuItem icon={<FiList />} onClick={() => setExportsView({ create: false })}>
                    My export history
                  </MenuItem>
                  <MenuDivider />
                </>
              )}
              <MenuItem icon={canImport ? <FiUpload /> : <FiList />} onClick={onImport}>
                {canImport ? "Import CSV" : "Import history"}
              </MenuItem>
              <MenuItem icon={<FiLayers />} onClick={onCategories}>
                Manage categories
              </MenuItem>
            </MenuList>
          </Menu>
          {canManage && <Button size="sm" h="34px" borderRadius="full" px={4} bg={t.accentHex} color="white" _hover={{ opacity: 0.92 }} leftIcon={<FiPlus />} onClick={() => onOpen()}>Register asset</Button>}
        </Flex>
        <Flex gap={2} align="center" display={{ base: "flex", md: "none" }} w="full">
          <Button size="sm" h="36px" flex={1} variant="outline" borderRadius="full" borderColor={t.borderColor} leftIcon={<FiMaximize />} onClick={() => setScanning(true)}>
            Scan
          </Button>
          <Button
            size="sm"
            h="36px"
            flex={1}
            variant={showMobileFilters || activeFilterCount > 0 ? "solid" : "outline"}
            colorScheme={showMobileFilters || activeFilterCount > 0 ? "blue" : "gray"}
            borderRadius="full"
            borderColor={t.borderColor}
            leftIcon={<FiSliders />}
            onClick={() => setShowMobileFilters((v) => !v)}
          >
            Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}
          </Button>
          <Menu placement="bottom-end" isLazy>
            <MenuButton
              as={IconButton}
              aria-label="More asset actions"
              icon={<FiMoreVertical />}
              size="sm"
              h="36px"
              w="36px"
              minW="36px"
              variant="outline"
              borderRadius="full"
              borderColor={t.borderColor}
            />
            <MenuList borderRadius="14px" borderColor={t.borderColor} fontSize="sm" zIndex={1400}>
              {canExport && (
                <MenuItem icon={<FiPrinter />} isDisabled={!selectedCount || loading || search.trim() !== query || Boolean(error)} onClick={() => setLabels(Object.values(selection))}>
                  Print labels{selectedCount ? ` (${selectedCount})` : ""}
                </MenuItem>
              )}
              {canExport && (
                <>
                  <MenuItem icon={<FiDownload />} isDisabled={loading || exporting || Boolean(error) || search.trim() !== query} onClick={() => void download("xlsx")}>
                    Export Excel (.xlsx)
                  </MenuItem>
                  <MenuItem icon={<FiDownload />} isDisabled={loading || exporting || Boolean(error) || search.trim() !== query} onClick={() => void download("csv")}>
                    Export CSV (.csv)
                  </MenuItem>
                  <MenuItem icon={<FiDownload />} onClick={() => setExportsView({ create: true })}>
                    Background CSV export
                  </MenuItem>
                  <MenuItem icon={<FiList />} onClick={() => setExportsView({ create: false })}>
                    My export history
                  </MenuItem>
                  <MenuDivider />
                </>
              )}
              <MenuItem icon={canImport ? <FiUpload /> : <FiList />} onClick={onImport}>
                {canImport ? "Import CSV" : "Import history"}
              </MenuItem>
              <MenuItem icon={<FiLayers />} onClick={onCategories}>
                Manage categories
              </MenuItem>
            </MenuList>
          </Menu>
        </Flex>
      </Flex>
      <Box display="grid" gridTemplateColumns={{ base: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", xl: "minmax(220px, 2fr) repeat(3, minmax(0, 1fr))" }} gap={2.5}>
        <InputGroup size="sm" gridColumn={{ base: "1 / -1", sm: "1 / -1", xl: "auto" }}>
          <InputLeftElement pointerEvents="none" color={t.mutedColor} h="36px"><FiSearch /></InputLeftElement>
          <Input aria-label="Search assets" h="36px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} placeholder="Search name, tag, serial..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </InputGroup>
        <Select display={{ base: showMobileFilters ? "block" : "none", md: "block" }} aria-label="Asset status" size="sm" h="36px" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">All statuses</option>{["available", "issued", "maintenance", "retired", "written_off", "disposed"].map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}</Select>
        <Box display={{ base: showMobileFilters ? "block" : "none", md: "block" }} minW={0}><AssetCategorySelect key={`category-filter:${reload}`} inputId="asset-category-filter" includeArchived clearable value={category} onChange={(value) => { setCategory(value); setPage(1); }} /></Box>
        <Box display={{ base: showMobileFilters ? "block" : "none", md: "block" }} minW={0} gridColumn={{ base: "auto", sm: "1 / -1", xl: "auto" }}><AssetLookup kind="locations" inputId="asset-inventory-filter" value={location} onChange={(value) => { setLocation(value); setPage(1); }} /></Box>
      </Box>
    </Box>
    {(error || downloadError) && <Stack p={3.5} spacing={2}>{error && <Alert status="error" borderRadius="12px"><AlertIcon />{error}</Alert>}{downloadError && <Alert status="error" borderRadius="12px"><AlertIcon />{downloadError}</Alert>}</Stack>}
    {viewMode === "table" && (
      <Box display={{ base: "none", lg: "block" }}>
        <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr>{canExport && <Th w="40px"><Checkbox aria-label="Select current page for labels" isChecked={Boolean(rows.data.length && visibleSelected === rows.data.length)} isIndeterminate={visibleSelected > 0 && visibleSelected < rows.data.length} isDisabled={loading || !rows.data.length || Boolean(error)} onChange={(event) => select(rows.data, event.target.checked)} /></Th>}<Th>Asset</Th><Th>Serial number</Th><Th>Inventory location</Th><Th>Custodian</Th><Th>Status</Th><Th textAlign="right">Action</Th></Tr></Thead><Tbody>{!rows.data.length && <Tr><Td colSpan={canExport ? 7 : 6} py={8} textAlign="center" color={t.mutedColor}>{loading ? "Loading assets..." : "No assets found. Click \"Register asset\" or use Import CSV under More actions to add inventory."}</Td></Tr>}{rows.data.map((asset) => <Tr key={asset._id} _hover={{ bg: t.hoverSurfaceBg }}>{canExport && <Td><Checkbox aria-label={`Select ${asset.tag} for labels`} isChecked={Boolean(selection[asset._id])} isDisabled={loading || Boolean(error) || !selection[asset._id] && selectedCount >= 100} onChange={(event) => select([asset], event.target.checked)} /></Td>}<Td whiteSpace="normal" minW="180px"><Text fontWeight="700" color={t.headingColor}>{asset.name}</Text><Text fontSize="xs" color={t.mutedColor}>{asset.tag} | {categoryLabel(asset.category, asset.categoryName)}</Text></Td><Td whiteSpace="normal" maxW="200px" overflowWrap="anywhere" fontSize="xs" color={t.mutedColor}>{asset.serialNumber || "Not recorded"}</Td><Td whiteSpace="normal" fontSize="sm">{asset.locationName || "Not assigned"}</Td><Td whiteSpace="normal">{asset.holder ? <><Text fontSize="sm" fontWeight="600">{asset.holder.name}</Text><Text fontSize="xs" color={t.mutedColor}>{asset.holder.code}</Text></> : <Text fontSize="xs" color={t.mutedColor}>Not issued</Text>}</Td><Td><Stack align="start" spacing={1}><Badge borderRadius="full" px={2} colorScheme={asset.status === "available" ? "green" : asset.status === "maintenance" ? "orange" : "blue"}>{statusLabel(asset.status)}</Badge>{asset.openIncident && <Badge borderRadius="full" px={2} colorScheme="red">Incident hold</Badge>}</Stack></Td><Td textAlign="right"><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onOpen(asset._id)}>Open</Button></Td></Tr>)}</Tbody></Table></TableContainer>
      </Box>
    )}
    <Box display={{ base: "block", lg: viewMode === "compact" ? "block" : "none" }} p={{ base: 3, md: 3.5 }}>
      {!rows.data.length ? <Text fontSize="sm" color={t.mutedColor} textAlign="center" py={6}>{loading ? "Loading assets..." : "No assets found. Click \"Register asset\" or use Import CSV under More actions to add inventory."}</Text> : (
        <Stack spacing={2.5}>
          {rows.data.map((asset) => (
            <Flex key={asset._id} p={3} borderRadius="14px" borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={asset.openIncident ? "red.400" : asset.status === "available" ? "green.400" : asset.status === "maintenance" ? "orange.400" : t.accentHex} bg={t.subtleSurfaceBg} justify="space-between" align={{ base: "start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={2.5}>
              <HStack spacing={3} minW={0} align="start">
                {canExport && <Checkbox mt={1} aria-label={`Select ${asset.tag} for labels`} isChecked={Boolean(selection[asset._id])} isDisabled={loading || Boolean(error) || !selection[asset._id] && selectedCount >= 100} onChange={(event) => select([asset], event.target.checked)} />}
                <Box minW={0}>
                  <HStack spacing={2} flexWrap="wrap">
                    <Text fontWeight="700" fontSize="sm" color={t.headingColor}>{asset.name}</Text>
                    <Badge borderRadius="full" px={2} colorScheme={asset.status === "available" ? "green" : asset.status === "maintenance" ? "orange" : "blue"}>{statusLabel(asset.status)}</Badge>
                    {asset.openIncident && <Badge borderRadius="full" px={2} colorScheme="red">Incident hold</Badge>}
                  </HStack>
                  <Text fontSize="xs" color={t.mutedColor} mt={0.5}>{asset.tag} · {categoryLabel(asset.category, asset.categoryName)} · SN: {asset.serialNumber || "N/A"}</Text>
                  <Text fontSize="xs" color={t.mutedColor} mt={0.5}>{asset.locationName || "No location"} {asset.holder ? `· Custodian: ${asset.holder.name} (${asset.holder.code})` : "· Unissued"}</Text>
                </Box>
              </HStack>
              <Button size="xs" h="30px" px={3.5} variant="outline" borderRadius="full" borderColor={t.borderColor} bg={t.surfaceBg} alignSelf={{ base: "flex-end", sm: "center" }} flexShrink={0} onClick={() => onOpen(asset._id)}>Open</Button>
            </Flex>
          ))}
        </Stack>
      )}
    </Box>
    {rows.pagination.totalPages > 1 && <Box px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor}><Pagination currentPage={page} totalPages={rows.pagination.totalPages} onPageChange={setPage} /></Box>}
    {labels && <AssetLabelsDrawer assets={labels} onClose={() => setLabels(null)} />}
    {scanning && <AssetScanDrawer onClose={() => setScanning(false)} onOpen={(id) => { setScanning(false); onOpen(id); }} />}
    {exportsView && <AssetExportsDrawer filters={{ search: query, status, category: category?.value || "all", officeLocation: location?.value || "" }} filterSummary={`${status === "all" ? "All statuses" : statusLabel(status)} | ${category?.label || "All categories"} | ${location?.label || "All locations"}${query ? ` | Search: ${query}` : ""}`} createInitially={exportsView.create} onClose={() => setExportsView(null)} />}
  </Box>;
}
function Assignments({ scope, onOpen, reload }: { scope: "mine" | "company"; onOpen: (id: string) => void; reload: number }) {
  const t = useWorkspaceV2Tokens();
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [rows, setRows] = useState<Page<Assignment>>({ data: [], pagination: emptyPage }), [page, setPage] = useState(1), [state, setState] = useState("active"), [search, setSearch] = useState(""), [query, setQuery] = useState(""), [error, setError] = useState(""), [loading, setLoading] = useState(true);
  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300); return () => clearTimeout(timer); }, [search]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError("");
    assetGet<Page<Assignment>>("/assignments", { scope, state, search: query || undefined, page, limit: 20 }, controller.signal).then((response) => { if (!controller.signal.aborted) setRows(response); }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [scope, state, query, page, reload]);
  return <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" boxShadow={t.cardShadow} overflow="hidden" minW={0}>
    <Flex p={{ base: 3.5, md: 4 }} borderBottomWidth="1px" borderColor={t.borderColor} justify="space-between" align={{ base: "stretch", md: "center" }} direction={{ base: "column", md: "row" }} gap={3}>
      <HStack flexWrap="wrap" gap={2.5} flex={1}>
        <InputGroup size="sm" maxW={{ base: "100%", md: "360px" }}>
          <InputLeftElement pointerEvents="none" color={t.mutedColor}><FiSearch /></InputLeftElement>
          <Input aria-label="Search asset handovers" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} placeholder={scope === "mine" ? "Asset name or tag" : "Asset or employee name / code"} value={search} onChange={(event) => setSearch(event.target.value)} />
        </InputGroup>
        <Select aria-label="Asset handover status" size="sm" borderRadius="full" bg={t.subtleSurfaceBg} borderColor={t.borderColor} maxW={{ base: "100%", md: "220px" }} value={state} onChange={(event) => { setState(event.target.value); setPage(1); }}><option value="active">In employee custody</option><option value="return_requested">Return requested</option><option value="returned">Returned</option><option value="voided">Voided records</option><option value="written_off">Written-off custody</option><option value="all">All handovers</option></Select>
      </HStack>
      <HStack display={{ base: "none", lg: "flex" }} p={1} bg={t.subtleSurfaceBg} borderRadius="full" borderWidth="1px" borderColor={t.borderColor} spacing={0.5} flexShrink={0}>
        <Button size="xs" borderRadius="full" leftIcon={<FiList />} variant="ghost" fontWeight={viewMode === "table" ? "700" : "600"} bg={viewMode === "table" ? t.pillBg : "transparent"} color={viewMode === "table" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "table" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("table")}>Table</Button>
        <Button size="xs" borderRadius="full" leftIcon={<FiLayers />} variant="ghost" fontWeight={viewMode === "compact" ? "700" : "600"} bg={viewMode === "compact" ? t.pillBg : "transparent"} color={viewMode === "compact" ? t.pillColor : t.mutedColor} _hover={{ bg: viewMode === "compact" ? t.pillBg : t.hoverSurfaceBg }} _active={{ bg: t.pillBg }} onClick={() => setViewMode("compact")}>Compact</Button>
      </HStack>
    </Flex>
    {error && <Box p={3.5}><Alert status="error" borderRadius="12px"><AlertIcon />{error}</Alert></Box>}
    {viewMode === "table" && (
      <Box display={{ base: "none", lg: "block" }}>
        <TableContainer overflowX="auto"><Table size="sm"><Thead bg={t.tableHeadBg}><Tr><Th>Asset</Th>{scope === "company" && <Th>Employee</Th>}<Th>Issued on</Th><Th>Status</Th><Th>Receipt</Th><Th textAlign="right">Action</Th></Tr></Thead><Tbody>{!rows.data.length && <Tr><Td colSpan={scope === "company" ? 6 : 5} py={8} textAlign="center" color={t.mutedColor}>{loading ? "Loading handovers..." : "No handovers in this view."}</Td></Tr>}{rows.data.map((record) => <Tr key={record._id} _hover={{ bg: t.hoverSurfaceBg }}><Td whiteSpace="normal" minW="180px"><Text fontWeight="700" color={t.headingColor}>{record.assetSnapshot.name}</Text><Text fontSize="xs" color={t.mutedColor}>{record.assetSnapshot.tag}</Text></Td>{scope === "company" && <Td whiteSpace="normal"><Text fontWeight="600" fontSize="sm">{record.employeeName}</Text><Text fontSize="xs" color={t.mutedColor}>{record.employeeCode}</Text></Td>}<Td fontSize="xs" color={t.mutedColor}>{dateTime(record.issuedAt)}</Td><Td><Badge borderRadius="full" px={2} colorScheme={record.status === "return_requested" ? "orange" : "gray"}>{statusLabel(record.status)}</Badge></Td><Td><Badge borderRadius="full" px={2} colorScheme={record.acknowledgedAt ? "green" : "yellow"}>{record.acknowledgedAt ? "Acknowledged" : "Not acknowledged"}</Badge></Td><Td textAlign="right"><Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} onClick={() => onOpen(record._id)}>Open</Button></Td></Tr>)}</Tbody></Table></TableContainer>
      </Box>
    )}
    <Box display={{ base: "block", lg: viewMode === "compact" ? "block" : "none" }} p={{ base: 3, md: 3.5 }}>
      {!rows.data.length ? <Text fontSize="sm" color={t.mutedColor} textAlign="center" py={6}>{loading ? "Loading handovers..." : "No handovers in this view."}</Text> : (
        <Stack spacing={2.5}>
          {rows.data.map((record) => (
            <Flex key={record._id} p={3} borderRadius="14px" borderWidth="1px" borderColor={t.borderColor} borderLeftWidth="4px" borderLeftColor={record.status === "return_requested" ? "orange.400" : record.acknowledgedAt ? "green.400" : t.accentHex} bg={t.subtleSurfaceBg} justify="space-between" align={{ base: "start", sm: "center" }} direction={{ base: "column", sm: "row" }} gap={2.5}>
              <Box minW={0}>
                <HStack spacing={2} flexWrap="wrap">
                  <Text fontWeight="700" fontSize="sm" color={t.headingColor}>{record.assetSnapshot.name}</Text>
                  <Badge borderRadius="full" px={2} colorScheme={record.status === "return_requested" ? "orange" : "gray"}>{statusLabel(record.status)}</Badge>
                  <Badge borderRadius="full" px={2} colorScheme={record.acknowledgedAt ? "green" : "yellow"}>{record.acknowledgedAt ? "Acknowledged" : "Not acknowledged"}</Badge>
                </HStack>
                <Text fontSize="xs" color={t.mutedColor} mt={0.5}>{record.assetSnapshot.tag}{scope === "company" ? ` · ${record.employeeName} (${record.employeeCode})` : ""} · Issued {dateTime(record.issuedAt)}</Text>
              </Box>
              <Button size="xs" variant="outline" borderRadius="full" borderColor={t.borderColor} flexShrink={0} onClick={() => onOpen(record._id)}>Open</Button>
            </Flex>
          ))}
        </Stack>
      )}
    </Box>
    {rows.pagination.totalPages > 1 && <Box px={{ base: 3.5, md: 4 }} py={3} borderTopWidth="1px" borderColor={t.borderColor}><Pagination currentPage={page} totalPages={rows.pagination.totalPages} onPageChange={setPage} /></Box>}
  </Box>;
}
export default observer(function AssetWorkspace() {
  const t = useWorkspaceV2Tokens();
  const user = stores.auth.user, ready = stores.auth.sessionReady && Boolean(user), companyAccount = Boolean(user?.company) && user?.role !== "superadmin", accountKey = `${user?._id || ""}:${user?.company?._id || user?.company || ""}`;
  const params = useSearchParams().toString();
  const [options, setOptions] = useState<{ canViewInventory: boolean; canManage: boolean; canManageClearances: boolean; canImport: boolean; canExport: boolean; canManageCategories: boolean } | null>(null), [error, setError] = useState(""), [reload, setReload] = useState(0), [workspaceReload, setWorkspaceReload] = useState(0), [tab, setTab] = useState(0);
  const [openedAsset, setOpenedAsset] = useState<{ id?: string; tab?: "purchase" } | null>(null), [openedAssignment, setOpenedAssignment] = useState<string | null>(null);
  const [openedDisposal, setOpenedDisposal] = useState<string | null>(null);
  const [openedIncident, setOpenedIncident] = useState<string | null>(null);
  const [openedService, setOpenedService] = useState<string | null>(null);
  const [openedWriteOff, setOpenedWriteOff] = useState<string | null>(null);
  const [openedClearance, setOpenedClearance] = useState<string | null>(null), [creatingClearance, setCreatingClearance] = useState(false), [returnClearance, setReturnClearance] = useState<string | null>(null);
  const [openedImport, setOpenedImport] = useState<{ id?: string } | null>(null), [returnImport, setReturnImport] = useState<string | null>(null);
  const [openedCategories, setOpenedCategories] = useState<{ id?: string } | null>(null);
  useEffect(() => {
    setOpenedAsset(null); setOpenedDisposal(null); setOpenedAssignment(null); setOpenedIncident(null); setOpenedService(null); setOpenedWriteOff(null); setOpenedClearance(null); setCreatingClearance(false); setReturnClearance(null); setOpenedImport(null); setReturnImport(null); setOpenedCategories(null); setOptions(null); setError("");
    if (!ready || !companyAccount) return;
    const controller = new AbortController();
    assetGet<{ data: NonNullable<typeof options> }>("/workspace", undefined, controller.signal).then(({ data }) => {
      if (!controller.signal.aborted) {
        const link = new URLSearchParams(params);
        if (data.canViewInventory && link.get("disposalId")) { setOptions(data); setTab(7); setOpenedDisposal(link.get("disposalId")); return; }
        if (data.canViewInventory && link.get("assetId")) { setOptions(data); setTab(0); setOpenedAsset({ id: link.get("assetId")!, tab: link.get("assetTab") === "purchase" ? "purchase" : undefined }); return; }
        setOptions(data); const query = new URLSearchParams(params), categoryId = query.get("categoryId"), importId = categoryId ? null : query.get("importId"), clearanceId = importId || categoryId ? null : query.get("clearanceId"), lossId = clearanceId || importId || categoryId ? null : query.get("writeOffId"), serviceId = lossId || clearanceId || importId || categoryId ? null : query.get("serviceOrderId"), incidentId = serviceId || lossId || clearanceId || importId || categoryId ? null : query.get("incidentId");
        setTab(importId || categoryId ? 0 : clearanceId ? data.canViewInventory ? 6 : 2 : lossId ? data.canViewInventory ? 5 : 0 : serviceId ? data.canViewInventory ? 4 : 0 : incidentId ? data.canViewInventory ? 3 : 1 : data.canViewInventory && query.get("view") === "mine" ? 2 : 0);
        setOpenedAssignment(incidentId || serviceId || lossId || clearanceId || importId || categoryId ? null : query.get("assignmentId")); setOpenedIncident(incidentId); setOpenedService(serviceId); setOpenedWriteOff(lossId); setOpenedClearance(clearanceId); setOpenedImport(importId ? { id: importId } : null); setOpenedCategories(categoryId ? { id: categoryId } : null);
      }
    }).catch((err) => { if (!controller.signal.aborted) setError(getApiErrorMessage(err)); });
    return () => controller.abort();
  }, [ready, companyAccount, accountKey, params, workspaceReload]);
  const changed = () => setReload((value) => value + 1);
  const leaveClearance = () => { setOpenedDisposal(null); if (openedClearance) setReturnClearance(openedClearance); setOpenedClearance(null); setCreatingClearance(false); setOpenedImport(null); setOpenedCategories(null); };
  const openAssignment = (id: string) => { leaveClearance(); setOpenedWriteOff(null); setOpenedService(null); setOpenedAsset(null); setOpenedIncident(null); setOpenedAssignment(id); };
  const openIncident = (id: string) => { leaveClearance(); setOpenedWriteOff(null); setOpenedService(null); setOpenedAsset(null); setOpenedAssignment(null); setOpenedIncident(id); };
  const openService = (id: string) => { leaveClearance(); setOpenedWriteOff(null); setOpenedAsset(null); setOpenedAssignment(null); setOpenedIncident(null); setOpenedService(id); };
  const openAsset = (id?: string, tab?: "purchase") => { leaveClearance(); setOpenedWriteOff(null); setOpenedAssignment(null); setOpenedIncident(null); setOpenedService(null); setOpenedAsset({ id, tab }); };
  const openDisposal = (id: string) => { leaveClearance(); setOpenedAsset(null); setOpenedWriteOff(null); setOpenedAssignment(null); setOpenedIncident(null); setOpenedService(null); setOpenedDisposal(id); };
  const openWriteOff = (id: string) => { leaveClearance(); setOpenedAsset(null); setOpenedAssignment(null); setOpenedIncident(null); setOpenedService(null); setOpenedWriteOff(id); };
  const openClearance = (id?: string) => { setOpenedDisposal(null); setOpenedAsset(null); setOpenedAssignment(null); setOpenedIncident(null); setOpenedService(null); setOpenedWriteOff(null); setReturnClearance(null); setOpenedImport(null); setReturnImport(null); setOpenedCategories(null); setCreatingClearance(!id); setOpenedClearance(id || null); };
  const openImport = (id?: string) => { setOpenedDisposal(null); setOpenedAsset(null); setOpenedAssignment(null); setOpenedIncident(null); setOpenedService(null); setOpenedWriteOff(null); setOpenedClearance(null); setCreatingClearance(false); setReturnClearance(null); setReturnImport(null); setOpenedCategories(null); setOpenedImport({ id }); };
  const openCategories = () => { setOpenedDisposal(null); setOpenedAsset(null); setOpenedAssignment(null); setOpenedIncident(null); setOpenedService(null); setOpenedWriteOff(null); setOpenedClearance(null); setCreatingClearance(false); setReturnClearance(null); setReturnImport(null); setOpenedImport(null); setOpenedCategories({}); };
  const closeRelated = (close: () => void) => { if (returnClearance) openClearance(returnClearance); else if (returnImport) openImport(returnImport); else close(); };
  if (!ready) return <Box w="full" minW={0}><Stack spacing={3.5} maxW="1520px" mx="auto"><Skeleton h="76px" borderRadius="18px" /><Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" p={4}><Stack spacing={3}><Skeleton h="36px" borderRadius="12px" /><Skeleton h="48px" borderRadius="12px" /><Skeleton h="48px" borderRadius="12px" /></Stack></Box></Stack></Box>;
  const tabStyle = {
    borderRadius: "12px",
    fontSize: "xs",
    fontWeight: "600",
    px: { base: 3, md: 3.5 },
    py: 2,
    whiteSpace: "nowrap" as const,
    flexShrink: 0,
    color: t.mutedColor,
    _selected: {
      bg: t.pillBg,
      color: t.pillColor,
      fontWeight: "700",
      boxShadow: "xs",
    },
  };
  const headerLoading = !options && !error;
  return <PermissionGate allowed={companyAccount} title="Company account required" description="Assets are managed inside a company."><Box w="full" minW={0}><Stack spacing={{ base: 3, md: 3.5 }} maxW="1520px" mx="auto">
    <V2PageHeader
      icon={FiBox}
      eyebrow={headerLoading || options?.canViewInventory ? "ASSET MANAGEMENT" : "MY EQUIPMENT"}
      titlePrefix={headerLoading || options?.canViewInventory ? "Asset" : "My"}
      titleHighlight={headerLoading || options?.canViewInventory ? "Operations" : "Assets"}
      subtitle="Manage inventory, employee handovers, incidents, service orders, clearances, disposals, and warranty coverage."
      actions={
        <Button size="sm" variant="outline" borderRadius="full" borderColor={t.borderColor} bg={t.surfaceBg} leftIcon={<FiRefreshCw />} onClick={() => { changed(); setWorkspaceReload((value) => value + 1); }}>Refresh</Button>
      }
    />
    {error && <Alert status="error" borderRadius="14px"><AlertIcon />{error}</Alert>}
    {returnClearance && <Button size="sm" variant="outline" borderRadius="full" borderColor={t.borderColor} alignSelf="start" onClick={() => openClearance(returnClearance)}>Back to asset clearance</Button>}
    {!options ? !error && (
      <Stack spacing={3}>
        <Skeleton h="44px" maxW="640px" borderRadius="16px" />
        <Box bg={t.surfaceBg} borderWidth="1px" borderColor={t.borderColor} borderRadius="18px" p={4} boxShadow={t.cardShadow}>
          <Stack spacing={3}>
            <Skeleton h="36px" borderRadius="12px" />
            <Skeleton h="46px" borderRadius="12px" />
            <Skeleton h="46px" borderRadius="12px" />
          </Stack>
        </Box>
      </Stack>
    ) : options.canViewInventory ? <Tabs index={tab} onChange={setTab} isLazy variant="unstyled">
      <TabList bg={t.surfaceBg} p={1.5} borderRadius="16px" borderWidth="1px" borderColor={t.borderColor} boxShadow={t.cardShadow} overflowX="auto" gap={1} display="inline-flex" maxW="100%" sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}>
        <Tab {...tabStyle}>Inventory</Tab><Tab {...tabStyle}>Employee handovers</Tab><Tab {...tabStyle}>My assets</Tab><Tab {...tabStyle}>Incidents</Tab><Tab {...tabStyle}>Service orders</Tab><Tab {...tabStyle}>Write-offs</Tab><Tab {...tabStyle}>Clearances</Tab><Tab {...tabStyle}>Disposals</Tab><Tab {...tabStyle}>Purchase and warranty</Tab>
      </TabList>
      <TabPanels mt={3}>
        <TabPanel p={0}><Inventory key={accountKey} canManage={options.canManage} canImport={options.canImport} canExport={options.canExport} reload={reload} onOpen={openAsset} onImport={() => openImport()} onCategories={openCategories} /></TabPanel>
        <TabPanel p={0}><Assignments key={`${accountKey}:company`} scope="company" reload={reload} onOpen={openAssignment} /></TabPanel>
        <TabPanel p={0}><Assignments key={`${accountKey}:mine`} scope="mine" reload={reload} onOpen={openAssignment} /></TabPanel>
        <TabPanel p={0}><AssetIncidentsList key={`${accountKey}:incidents`} scope="company" reload={reload} onOpen={openIncident} /></TabPanel>
        <TabPanel p={0}><AssetServicesList key={`${accountKey}:services`} reload={reload} onOpen={openService} /></TabPanel>
        <TabPanel p={0}><AssetWriteOffList key={`${accountKey}:writeoffs`} reload={reload} onOpen={openWriteOff} /></TabPanel>
        <TabPanel p={0}><AssetClearanceList key={`${accountKey}:clearances`} scope="company" canManage={options.canManageClearances} reload={reload} onOpen={openClearance} onCreate={() => openClearance()} /></TabPanel>
        <TabPanel p={0}><AssetDisposalsList key={`${accountKey}:disposals`} reload={reload} onOpen={openDisposal} /></TabPanel>
        <TabPanel p={0}><AssetPurchasesList key={`${accountKey}:purchases`} reload={reload} canManage={options.canManage} onOpen={id => openAsset(id, "purchase")} /></TabPanel>
      </TabPanels>
    </Tabs> : <Tabs index={tab} onChange={setTab} isLazy variant="unstyled"><TabList bg={t.surfaceBg} p={1.5} borderRadius="16px" borderWidth="1px" borderColor={t.borderColor} boxShadow={t.cardShadow} overflowX="auto" gap={1} display="inline-flex" maxW="100%" sx={{ scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}><Tab {...tabStyle}>My assets</Tab><Tab {...tabStyle}>My incidents</Tab><Tab {...tabStyle}>My clearances</Tab></TabList><TabPanels mt={3}>
      <TabPanel p={0}><Assignments key={`${accountKey}:mine`} scope="mine" reload={reload} onOpen={openAssignment} /></TabPanel>
      <TabPanel p={0}><AssetIncidentsList key={`${accountKey}:my-incidents`} scope="mine" reload={reload} onOpen={openIncident} /></TabPanel>
      <TabPanel p={0}><AssetClearanceList key={`${accountKey}:my-clearances`} scope="mine" canManage={false} reload={reload} onOpen={openClearance} onCreate={() => openClearance()} /></TabPanel>
    </TabPanels></Tabs>}
    {openedAsset && <AssetDrawer key={`${accountKey}:${openedAsset.id || "new"}:${openedAsset.tab || "details"}`} assetId={openedAsset.id} initialTab={openedAsset.tab} onClose={() => closeRelated(() => setOpenedAsset(null))} onChanged={changed} onAssignment={openAssignment} onIncident={openIncident} onService={openService} onWriteOff={openWriteOff} onDisposal={openDisposal} />}
    {openedDisposal && <AssetDisposalDrawer key={`${accountKey}:${openedDisposal}`} disposalId={openedDisposal} onClose={() => closeRelated(() => setOpenedDisposal(null))} onChanged={changed} onAsset={openAsset} />}
    {openedAssignment && <AssetAssignmentDrawer key={openedAssignment} assignmentId={openedAssignment} onClose={() => closeRelated(() => setOpenedAssignment(null))} onChanged={changed} onIncident={openIncident} />}
    {openedIncident && <AssetIncidentDrawer key={openedIncident} incidentId={openedIncident} onClose={() => closeRelated(() => setOpenedIncident(null))} onChanged={changed} onService={openService} onWriteOff={openWriteOff} />}
    {openedService && <AssetServiceDrawer key={openedService} serviceOrderId={openedService} onClose={() => closeRelated(() => setOpenedService(null))} onChanged={changed} onAsset={openAsset} onIncident={openIncident} onWriteOff={openWriteOff} />}
    {openedWriteOff && <AssetWriteOffDrawer key={openedWriteOff} writeOffId={openedWriteOff} onClose={() => closeRelated(() => setOpenedWriteOff(null))} onChanged={changed} onAsset={openAsset} onIncident={openIncident} />}
    {creatingClearance && <AssetClearanceCreate onClose={() => setCreatingClearance(false)} onSaved={(id) => { changed(); openClearance(id); }} />}
    {openedClearance && <AssetClearanceDrawer key={openedClearance} clearanceId={openedClearance} onClose={() => setOpenedClearance(null)} onChanged={changed} onAssignment={openAssignment} onIncident={openIncident} onWriteOff={openWriteOff} />}
    {openedImport && <AssetImportDrawer key={openedImport.id || "new-import"} importId={openedImport.id} canImport={Boolean(options?.canImport)} onClose={() => setOpenedImport(null)} onChanged={changed} onAsset={(id, batchId) => { openAsset(id); setReturnImport(batchId); }} />}
    {openedCategories && <AssetCategoriesDrawer key={openedCategories.id || "category-catalog"} categoryId={openedCategories.id} canManage={Boolean(options?.canManageCategories)} onClose={() => setOpenedCategories(null)} onChanged={changed} />}
  </Stack></Box></PermissionGate>;
});
