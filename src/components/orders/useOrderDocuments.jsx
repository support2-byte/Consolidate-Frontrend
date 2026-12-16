import { useContext, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { AppContext } from "../../context/AppContext";
import { WharfageConsignmentNote } from "../../generators/mblGenerator";
import { HouseBillOfLading } from "../../generators/hblGenerator";
import {
  PartyShipperUndertakingForANF,
  PartyShipperIndemnityForEachOrderFormat,
  DubaiLetterOfIndemnityForCustoms,
  KarachiGovtCustomsStampPaperUndertakingFormat,
  KarachiUndertakingForCustomsEachSenderShouldGive,
  ReceiverUndertakingForDubaiCustoms,
  ReceiverUndertakingDubaiANF,
  SenderUndertakingForThirdPartyShipper,
} from "../../documents/orderDocuments";
import { withParty } from "../../utils/orders/Orders.helpers";
import { makeHandleDocuments } from "../../utils/orders/Orders.actions";
import { DocumentsDialog } from "./Orders.sections";

const notify = (value) => {
  const next = typeof value === "function" ? value({}) : value;
  if (!next?.message) return;
  if (next.severity === "error") toast.error(next.message);
  else if (next.severity === "warning") toast.warning(next.message);
  else toast.info(next.message);
};

const useOrderDocuments = () => {
  const { places, companies } = useContext(AppContext);
  const [openDocumentsModal, setOpenDocumentsModal] = useState(false);
  const [hubTab, setHubTab] = useState(0);
  const [signPreselect, setSignPreselect] = useState([]);
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [trackerKey, setTrackerKey] = useState(0);
  const [, setDocumentsLoading] = useState(false);
  const [tempOrderId, setTempOrderId] = useState(null);
  const [docTab, setDocTab] = useState(0);
  const [activeDocKey, setActiveDocKey] = useState(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [activeOrderData, setActiveOrderData] = useState(null);
  const [hblCustomText, setHblCustomText] = useState("");
  const printFrameRef = useRef(null);

  const getPlacePort = (placeId) => {
    if (!placeId) return "-";
    const key = String(placeId).trim().toLowerCase();
    const place = (places || []).find(
      (p) =>
        String(p.id) === String(placeId) ||
        String(p.name || "")
          .trim()
          .toLowerCase() === key,
    );
    if (!place) return placeId;
    return place.port?.trim() || place.name;
  };

  const openDocuments = makeHandleDocuments({
    setHubTab,
    setSignPreselect,
    setTempOrderId,
    setDocumentsLoading,
    setOpenDocumentsModal,
    setActiveDocKey,
    setSelectedCompanyId,
    setActiveOrderData,
    setHblCustomText,
    setSnackbar: notify,
  });

  const closeDocuments = () => {
    setOpenDocumentsModal(false);
    setHubTab(0);
    setSignPreselect([]);
    setTempOrderId(null);
    setActiveDocKey(null);
    setSelectedCompanyId("");
    setActiveOrderData(null);
  };

  const generators = {
    "WHARFAGE - CONSIGNMENT NOTE.pdf": (d, c, o) =>
      WharfageConsignmentNote(d, c, {
        ...o,
        placeLabel: (x) => (x ? getPlacePort(x) : x),
      }),
    "House Bill of Lading (HBL).pdf": (d, c, o) =>
      HouseBillOfLading(d, c, getPlacePort, o),
    "3rd Party Shipper Undertaking for ANF.pdf": PartyShipperUndertakingForANF,
    "3rd Party Shipper Indemnity for each order format.pdf":
      PartyShipperIndemnityForEachOrderFormat,
    "Dubai Letter of Idemnity for Customs.pdf": withParty(
      "receiver",
      DubaiLetterOfIndemnityForCustoms,
    ),
    "Karachi Govt. Customs Stamp paper undertaking format.pdf":
      KarachiGovtCustomsStampPaperUndertakingFormat,
    "Karachi, Undertaking for Customs, Each sender should give.pdf":
      KarachiUndertakingForCustomsEachSenderShouldGive,
    "Receiver Undertaking for Dubai Customs.pdf": withParty(
      "receiver",
      ReceiverUndertakingForDubaiCustoms,
    ),
    "Receiver Undertaking Dubai ANF.pdf": withParty(
      "receiver",
      ReceiverUndertakingDubaiANF,
    ),
    "Sender Undertaking for 3rd Party Shipper.pdf":
      SenderUndertakingForThirdPartyShipper,
  };

  const isBrandable = (docName) => !!generators[docName];

  const activeCompany =
    companies?.find((c) => c.id === selectedCompanyId) || null;

  const activeDocHtml = useMemo(() => {
    if (!activeDocKey || !activeOrderData) return "";
    if (!generators[activeDocKey] || !activeCompany) return "";
    return generators[activeDocKey](activeOrderData, activeCompany, {
      variant: "original",
      customText: hblCustomText,
    });
  }, [activeDocKey, activeOrderData, activeCompany, places, hblCustomText]);

  const handlePrintActiveDoc = () => {
    if (!activeDocHtml || !printFrameRef.current) return;
    const frame = printFrameRef.current;
    const doc = frame.contentWindow.document;
    doc.open();
    doc.write(activeDocHtml);
    doc.close();
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };

  const documentsDialog = (
    <DocumentsDialog
      activeDocHtml={activeDocHtml}
      activeDocKey={activeDocKey}
      activeOrderData={activeOrderData}
      companies={companies}
      docTab={docTab}
      getPlacePort={getPlacePort}
      handleCloseDocumentsModal={closeDocuments}
      handlePrintActiveDoc={handlePrintActiveDoc}
      hblCustomText={hblCustomText}
      hubTab={hubTab}
      isBrandable={isBrandable}
      openDocumentsModal={openDocumentsModal}
      printFrameRef={printFrameRef}
      selectedCompanyId={selectedCompanyId}
      sendDialogOpen={sendDialogOpen}
      setActiveDocKey={setActiveDocKey}
      setDocTab={setDocTab}
      setHblCustomText={setHblCustomText}
      setHubTab={setHubTab}
      setSelectedCompanyId={setSelectedCompanyId}
      setSendDialogOpen={setSendDialogOpen}
      setSignPreselect={setSignPreselect}
      setTrackerKey={setTrackerKey}
      signPreselect={signPreselect}
      tempOrderId={tempOrderId}
      trackerKey={trackerKey}
    />
  );

  return { openDocuments, documentsDialog };
};

export default useOrderDocuments;
