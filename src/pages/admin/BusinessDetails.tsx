import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Store,
  MapPin,
  Calendar,
  FileText,
  CheckCircle,
  XCircle,
  Ban,
  Package,
  Wrench,
  Eye,
  MessageSquare,
  Clock,
  AlertCircle,
  ShieldCheck,
  Building2,
  Hash,
  CreditCard,
  Shield,
  ExternalLink,
  EyeOff,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { Business } from '@/types/business';
import { getBusiness, verifyBusiness, rejectBusiness, terminateBusinessByAdmin, startVerification, deleteRejectedBusiness } from '@/services/firebase/business';
import { getUserById } from '@/services/firebase/users';
import { useAuth } from '@hooks/useAuth';
import { BusinessCategory, BusinessStatus } from '@/types/enums';
import { getBusinessCategoryLabel } from '@/types/enums';
import TerminateBusinessModal from '@/components/admin/TerminateBusinessModal';
import ConfirmDialog, { ConfirmDialogVariant } from '@/components/common/ConfirmDialog';
import { Timestamp } from 'firebase/firestore';

// Helper: normalize Timestamp / JS Date
const toDate = (val: any): Date | null => {
  if (!val && val !== 0) return null;
  if (val && typeof val.toDate === "function") {
    try {
      return val.toDate();
    } catch {
      return null;
    }
  }
  if (val instanceof Date) return val;
  if (
    val &&
    typeof val.seconds === "number" &&
    typeof val.nanoseconds === "number"
  ) {
    try {
      return new Timestamp(val.seconds, val.nanoseconds).toDate();
    } catch {
      return null;
    }
  }
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
};

// Helper: Format date with time
const formatDateTime = (timestamp: any) => {
  if (!timestamp) return { date: "N/A", time: "" };
  const date = toDate(timestamp);
  if (!date) return { date: "N/A", time: "" };

  const dateStr = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const timeStr = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return { date: dateStr, time: timeStr };
};

const BusinessDetails = () => {
  const { businessId } = useParams<{ businessId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<BusinessCategory[]>([]);
  const [showAadhar, setShowAadhar] = useState(false);
  const [showGST, setShowGST] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [verifiedByName, setVerifiedByName] = useState<string | null>(null);
  const [allBusinessIds, setAllBusinessIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [showTerminateModal, setShowTerminateModal] = useState(false);
  const [showStartVerificationDialog, setShowStartVerificationDialog] = useState(false);

  useEffect(() => {
    // Load business IDs from sessionStorage only
    const storedIds = sessionStorage.getItem('businessListIds');
    if (storedIds) {
      try {
        const ids = JSON.parse(storedIds);
        setAllBusinessIds(ids);
      } catch (error) {
        console.error('Error parsing stored business IDs:', error);
        setAllBusinessIds([]);
      }
    } else {
      // No stored IDs - navigation will be disabled
      setAllBusinessIds([]);
    }
  }, []);

  useEffect(() => {
    fetchBusiness();
  }, [businessId]);

  // Update current index whenever businessId or allBusinessIds changes
  useEffect(() => {
    if (businessId && allBusinessIds.length > 0) {
      const index = allBusinessIds.indexOf(businessId);
      setCurrentIndex(index);
    }
  }, [businessId, allBusinessIds]);

  const fetchBusiness = async () => {
    if (!businessId) return;

    setLoading(true);
    try {
      const data = await getBusiness(businessId);
      if (data) {
        setBusiness(data);
        setSelectedCategories(data.approvedCategories || []);

        // Fetch verifier's name if available
        if (data.verifiedBy) {
          const verifier = await getUserById(data.verifiedBy);
          if (verifier) {
            setVerifiedByName(verifier.name);
          }
        }
      } else {
        toast.error('Business not found');
        navigate('/operations/businesses');
      }
    } catch (error) {
      console.error('Error fetching business:', error);
      toast.error('Failed to load business details');
    } finally {
      setLoading(false);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      const prevId = allBusinessIds[currentIndex - 1];
      navigate(`/operations/businesses/${prevId}`);
    }
  };

  const handleNext = () => {
    if (currentIndex < allBusinessIds.length - 1) {
      const nextId = allBusinessIds[currentIndex + 1];
      navigate(`/operations/businesses/${nextId}`);
    }
  };

  const handleStartVerification = () => {
    setShowStartVerificationDialog(true);
  };

  const confirmStartVerification = async () => {
    if (!user || !business) return;

    setShowStartVerificationDialog(false);
    setActionLoading(true);
    try {
      await startVerification(business.id, user.uid);
      toast.success('Verification started');
      fetchBusiness();
    } catch (error) {
      console.error('Error starting verification:', error);
      toast.error('Failed to start verification');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!user || !business) return;

    if (selectedCategories.length === 0) {
      toast.error('Please select at least one category to approve');
      return;
    }

    setActionLoading(true);
    try {
      await verifyBusiness(business.id, user.uid, selectedCategories);
      toast.success('Business approved successfully');
      fetchBusiness();
    } catch (error) {
      console.error('Error approving business:', error);
      toast.error('Failed to approve business');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!user || !business) return;

    const reason = window.prompt('Please provide a reason for rejection:');
    if (!reason) return;

    setActionLoading(true);
    try {
      await rejectBusiness(business.id, user.uid, reason);
      toast.success('Business rejected');
      navigate('/operations/businesses');
    } catch (error) {
      console.error('Error rejecting business:', error);
      toast.error('Failed to reject business');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !business) return;

    if (!window.confirm('Are you sure you want to delete this rejected business? This will move it to TERMINATED status and hide it from admin views.')) {
      return;
    }

    setActionLoading(true);
    try {
      await deleteRejectedBusiness(business.id, user.uid);
      toast.success('Business deleted successfully');
      navigate('/operations/businesses');
    } catch (error) {
      console.error('Error deleting business:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete business');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTerminate = async (reason: string) => {
    if (!user || !business) return;

    await terminateBusinessByAdmin(business.id, user.uid, reason);
    toast.success('Business terminated successfully');
    setShowTerminateModal(false);
    navigate('/operations/businesses');
  };

  const handleCategoryToggle = (category: BusinessCategory) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  };

  const handleCopy = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Copy to clipboard error:', error);
      toast.error('Failed to copy');
    }
  };

  const maskText = (text: string) => {
    return '*'.repeat(text.length);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-gray-500">Business not found</p>
      </div>
    );
  }

  const getStatusConfig = (status: string) => {
    switch (status) {
      case BusinessStatus.APPROVED:
        return { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Approved' };
      case BusinessStatus.REQUESTED:
        return { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Requested' };
      case BusinessStatus.VERIFICATION:
        return { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', label: 'Verification' };
      case BusinessStatus.REJECTED:
        return { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', label: 'Rejected' };
      case BusinessStatus.TERMINATED:
        return { bg: 'bg-gray-900', text: 'text-white', border: 'border-gray-900', label: 'Terminated' };
      default:
        return { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200', label: 'Unknown' };
    }
  };

  const statusConfig = getStatusConfig(business.status);

  return (
    <div className="space-y-4 pb-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/operations/businesses"
          className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Businesses</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevious}
            disabled={currentIndex <= 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
            title="Previous Business"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <button
            onClick={handleNext}
            disabled={currentIndex >= allBusinessIds.length - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
            title="Next Business"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Header Card */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="relative bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 px-6 py-5 border-b border-gray-100">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="w-12 h-12 bg-white rounded-lg shadow-sm border border-gray-200 flex items-center justify-center flex-shrink-0">
                <Store className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-xl font-semibold text-gray-900 truncate">{business.businessName}</h1>
              </div>
            </div>
            <div className={`px-3 py-1.5 rounded-md border text-xs font-medium flex-shrink-0 ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}>
              {statusConfig.label}
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-4 divide-x divide-gray-100 bg-gray-50">
          <div className="px-5 py-3.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Eye className="w-3.5 h-3.5 text-blue-600" />
              <p className="text-xs text-gray-500">Views</p>
            </div>
            <p className="text-xl font-semibold text-gray-900">{(business.analytics.totalViews || 0).toLocaleString()}</p>
          </div>
          <div className="px-5 py-3.5">
            <div className="flex items-center gap-1.5 mb-1">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
              <p className="text-xs text-gray-500">Inquiries</p>
            </div>
            <p className="text-xl font-semibold text-gray-900">{(business.analytics.totalContacts || 0).toLocaleString()}</p>
          </div>
          <div className="px-5 py-3.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Package className="w-3.5 h-3.5 text-purple-600" />
              <p className="text-xs text-gray-500">Products</p>
            </div>
            <p className="text-xl font-semibold text-gray-900">{business.analytics.activeProducts || 0}</p>
          </div>
          <div className="px-5 py-3.5">
            <div className="flex items-center gap-1.5 mb-1">
              <Wrench className="w-3.5 h-3.5 text-amber-600" />
              <p className="text-xs text-gray-500">Services</p>
            </div>
            <p className="text-xl font-semibold text-gray-900">{business.analytics.activeServices || 0}</p>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left - Main Content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Business Details */}
          <div className="bg-white border border-gray-200 rounded-lg p-5">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-4 h-4 text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900">Business Details</h2>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <p className="text-xs text-gray-500 mb-1">Business Name</p>
                <p className="text-gray-900">{business.businessName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Owner</p>
                <p className="text-gray-900">{business.ownerName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Phone</p>
                <p className="text-gray-900">{business.contact.phone}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">WhatsApp</p>
                <p className="text-gray-900">{business.contact.whatsapp}</p>
              </div>
              {business.contact.email && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Email</p>
                  <p className="text-gray-900 truncate">{business.contact.email}</p>
                </div>
              )}
              {business.contact.website && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">Website</p>
                  <a
                    href={business.contact.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 truncate"
                  >
                    <span className="truncate">{business.contact.website}</span>
                    <ExternalLink className="w-3 h-3 flex-shrink-0" />
                  </a>
                </div>
              )}
              <div className="col-span-2">
                <p className="text-xs text-gray-500 mb-1">Address</p>
                <p className="text-gray-900 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 text-gray-400 flex-shrink-0" />
                  <span>
                    {business.address.street}, {business.address.area}
                    {business.address.landmark && `, ${business.address.landmark}`}, {business.address.town}, {business.address.city}, {business.address.state} - {business.address.pincode}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Verification Documents & Timeline Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Verification Documents */}
            <div className="bg-white border border-gray-200 rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4 text-gray-400" />
                <h2 className="text-sm font-semibold text-gray-900">Verification Documents</h2>
              </div>

              <div className="space-y-3 text-sm">
                {/* Aadhar */}
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-400" />
                      <p className="text-xs font-medium text-gray-900">Owner Aadhar</p>
                    </div>
                    <a
                      href={business.ownerAadhar.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                    >
                      View
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-gray-900 font-medium font-mono w-28">
                      {showAadhar ? business.ownerAadhar.number : maskText(business.ownerAadhar.number)}
                    </p>
                    <button
                      onClick={() => setShowAadhar(!showAadhar)}
                      className="p-1 hover:bg-gray-200 rounded transition-colors"
                      title={showAadhar ? 'Hide' : 'Show'}
                    >
                      {showAadhar ? <EyeOff className="w-3.5 h-3.5 text-gray-600" /> : <Eye className="w-3.5 h-3.5 text-gray-600" />}
                    </button>
                    <button
                      onClick={() => handleCopy(business.ownerAadhar.number, 'aadhar')}
                      className="p-1 hover:bg-gray-200 rounded transition-colors"
                      title="Copy"
                    >
                      {copiedField === 'aadhar' ? (
                        <Check className="w-3.5 h-3.5 text-green-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-gray-600" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{business.ownerAadhar.name}</p>
                </div>

                {/* GST */}
                {business.gstNumber && business.gstDocument && (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-gray-400" />
                        <p className="text-xs font-medium text-gray-900">GST Certificate</p>
                      </div>
                      <a
                        href={business.gstDocument.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                      >
                        View
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-gray-900 font-medium font-mono w-32">
                        {showGST ? business.gstNumber : maskText(business.gstNumber || '')}
                      </p>
                      <button
                        onClick={() => setShowGST(!showGST)}
                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                        title={showGST ? 'Hide' : 'Show'}
                      >
                        {showGST ? <EyeOff className="w-3.5 h-3.5 text-gray-600" /> : <Eye className="w-3.5 h-3.5 text-gray-600" />}
                      </button>
                      <button
                        onClick={() => handleCopy(business.gstNumber || '', 'gst')}
                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                        title="Copy"
                      >
                        {copiedField === 'gst' ? (
                          <Check className="w-3.5 h-3.5 text-green-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-gray-600" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Registration Document */}
                {business.registrationDocument && (
                  <div className="flex items-start justify-between gap-4 p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <p className="text-xs font-medium text-gray-900">Registration Document</p>
                      </div>
                      <p className="text-xs text-gray-600 truncate">{business.registrationDocument.fileName}</p>
                    </div>
                    <a
                      href={business.registrationDocument.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap flex items-center gap-1"
                    >
                      View
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {/* Additional Documents */}
                {business.additionalDocuments && business.additionalDocuments.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 mb-2">Additional Documents</p>
                    <div className="space-y-2">
                      {business.additionalDocuments.map((doc, index) => (
                        <div key={index} className="flex items-start justify-between gap-4 p-3 bg-gray-50 rounded-lg border border-gray-100">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-600 truncate">{doc.fileName}</p>
                          </div>
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap flex items-center gap-1"
                          >
                            View
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-white border border-gray-200 rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="w-4 h-4 text-gray-400" />
                <h2 className="text-sm font-semibold text-gray-900">Timeline</h2>
              </div>

              {/* Vertical Timeline - Recent at Top */}
              <div className="relative pl-7 flex flex-col-reverse gap-5">
                {/* Vertical Line - connects dot centers, only between dots */}
                <div className="absolute left-[10px] top-[8px] w-0.5 bg-gray-200" style={{ height: 'calc(100% - 40px)' }}></div>

                {/* Requested (oldest - at bottom) */}
                <div className="relative">
                  <div className="absolute -left-[25px] top-0 w-4 h-4 bg-yellow-500 rounded-full border-2 border-white shadow-sm"></div>
                  <div>
                    <p className="text-xs font-semibold text-yellow-600">Requested</p>
                    <p className="text-xs text-gray-600 mt-0.5">
                      {formatDateTime(business.createdAt).date} · {formatDateTime(business.createdAt).time}
                    </p>
                  </div>
                </div>

                {/* Verification */}
                {business.verificationStartedAt && (
                  <div className="relative">
                    <div className="absolute -left-[25px] top-0 w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
                    <div>
                      <p className="text-xs font-semibold text-blue-600">Verification</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {formatDateTime(business.verificationStartedAt).date} · {formatDateTime(business.verificationStartedAt).time} <span className="font-bold">~</span> {business.verifiedAt ? `${formatDateTime(business.verifiedAt).date} · ${formatDateTime(business.verifiedAt).time}` : '--'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Approved */}
                {business.verifiedAt && (
                  <div className="relative">
                    <div className="absolute -left-[25px] top-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
                    <div>
                      <p className="text-xs font-semibold text-green-600">Approved</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {formatDateTime(business.verifiedAt).date} · {formatDateTime(business.verifiedAt).time}
                      </p>
                      {verifiedByName && (
                        <p className="text-[10px] text-gray-500 italic mt-1">By: {verifiedByName}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Rejected - only show if NOT approved */}
                {!business.verifiedAt && (business.rejectedAt || (business.rejectedReason && business.status === BusinessStatus.REJECTED)) && (
                  <div className="relative">
                    <div className="absolute -left-[25px] top-0 w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-sm"></div>
                    <div>
                      <p className="text-xs font-semibold text-red-600">Rejected</p>
                      {business.rejectedAt && (
                        <p className="text-xs text-gray-600 mt-0.5">
                          {formatDateTime(business.rejectedAt).date} · {formatDateTime(business.rejectedAt).time}
                        </p>
                      )}
                      {business.rejectedReason && (
                        <p className="text-xs text-red-600 italic mt-1">Reason: {business.rejectedReason}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Terminated (newest - at top if exists) */}
                {business.terminatedAt && (
                  <div className="relative">
                    <div className="absolute -left-[25px] top-0 w-4 h-4 bg-gray-900 rounded-full border-2 border-white shadow-sm"></div>
                    <div>
                      <p className="text-xs font-semibold text-gray-900">Terminated</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {formatDateTime(business.terminatedAt).date} · {formatDateTime(business.terminatedAt).time}
                      </p>
                      {business.terminationReason && (
                        <p className="text-xs text-gray-600 italic mt-1">Reason: {business.terminationReason}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right - Sidebar */}
        <div className="flex flex-col gap-4">
          {/* Actions for REQUESTED status */}
          {business.status === BusinessStatus.REQUESTED && (
            <div className="bg-white border border-gray-200 rounded-lg p-5 order-first">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Actions</h2>
              <div className="space-y-2">
                <button
                  onClick={handleStartVerification}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Clock className="w-4 h-4" />
                  Start Verification
                </button>
                <button
                  onClick={handleReject}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 border-2 border-rose-300 text-rose-700 text-sm font-medium rounded-lg hover:bg-rose-100 hover:border-rose-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
              </div>
              <p className="mt-3 px-2 py-1.5 text-xs text-blue-700 bg-blue-50 rounded flex items-start gap-1.5">
                <AlertCircle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                <span>Click "Start Verification" to begin reviewing this business application.</span>
              </p>
            </div>
          )}

          {/* Actions for VERIFICATION status */}
          {business.status === BusinessStatus.VERIFICATION && (
            <div className="bg-white border border-gray-200 rounded-lg p-5 order-first">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Actions</h2>
              <div className="space-y-2">
                <button
                  onClick={handleApprove}
                  disabled={actionLoading || selectedCategories.length === 0}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle className="w-4 h-4" />
                  Approve Business
                </button>
                <button
                  onClick={handleReject}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 border-2 border-rose-300 text-rose-700 text-sm font-medium rounded-lg hover:bg-rose-100 hover:border-rose-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
              </div>
              {selectedCategories.length === 0 && (
                <p className="mt-2 px-2 py-1.5 text-xs text-amber-700 flex items-center gap-1.5">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  <span>Select at least one category</span>
                </p>
              )}
            </div>
          )}

          {/* Actions for APPROVED status */}
          {business.status === BusinessStatus.APPROVED && (
            <div className="bg-white border border-gray-200 rounded-lg p-5 order-last">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Actions</h2>
              <button
                onClick={() => setShowTerminateModal(true)}
                disabled={actionLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-900 text-white text-sm font-medium rounded-lg hover:bg-red-950 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Ban className="w-4 h-4" />
                Terminate Business
              </button>
              <p className="mt-2 px-2 py-1.5 text-xs text-gray-600 flex items-start gap-1.5">
                <AlertCircle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                <span>This will terminate the business, deactivate all products/services, and remove the owner's business role.</span>
              </p>
            </div>
          )}

          {/* Actions for REJECTED status */}
          {business.status === BusinessStatus.REJECTED && (
            <div className="bg-white border border-gray-200 rounded-lg p-5 order-last">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Actions</h2>
              <div className="space-y-3">
                <p className="text-xs text-gray-600">
                  This business has been rejected and cannot be restored.
                </p>
                <button
                  onClick={handleDelete}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 border-2 border-red-300 text-red-700 text-sm font-medium rounded-lg hover:bg-red-100 hover:border-red-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Business
                </button>
                <p className="text-xs text-gray-500 italic">
                  Deleting will move this business to TERMINATED status and hide it from admin views.
                </p>
              </div>
            </div>
          )}

          {/* Read-only for TERMINATED status */}
          {business.status === BusinessStatus.TERMINATED && (
            <div className="bg-white border border-gray-200 rounded-lg p-5 order-last">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Status</h2>
              <p className="text-xs text-gray-600">
                This business has been terminated and cannot be restored.
              </p>
            </div>
          )}

          {/* Categories - always order-2 (middle) */}
          <div className="bg-white border border-gray-200 rounded-lg p-5 order-2">
            <div className="flex items-center gap-2 mb-4">
              <Hash className="w-4 h-4 text-gray-400" />
              <h2 className="text-sm font-semibold text-gray-900">Categories</h2>
            </div>

            <div className="space-y-4">
              {/* Pending Approval Categories (for VERIFICATION status) */}
              {business.status === BusinessStatus.VERIFICATION && business.pendingCategories.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-2">Requested Categories (Select to Approve)</p>
                  <div className="flex flex-wrap gap-2">
                    {business.pendingCategories.map((catRequest) => (
                      <button
                        key={catRequest.id}
                        onClick={() => handleCategoryToggle(catRequest.category)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedCategories.includes(catRequest.category)
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : 'bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-400 hover:bg-blue-100'
                          }`}
                      >
                        {getBusinessCategoryLabel(catRequest.category)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Show pending categories as read-only for REQUESTED status */}
              {business.status === BusinessStatus.REQUESTED && business.pendingCategories.length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-2">Requested Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {business.pendingCategories.map((catRequest) => (
                      <span
                        key={catRequest.id}
                        className="px-3 py-1.5 bg-gray-50 text-gray-700 border border-gray-200 rounded-full text-xs font-medium"
                      >
                        {getBusinessCategoryLabel(catRequest.category)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Approved Categories */}
              {business.approvedCategories && business.approvedCategories.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <p className="text-xs text-gray-500">Approved Categories</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {business.approvedCategories.map((cat) => (
                      <span
                        key={cat}
                        className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-medium"
                      >
                        {getBusinessCategoryLabel(cat)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Pending Additional Categories (for non-requested businesses) */}
              {business.pendingCategories && business.pendingCategories.length > 0 && business.status !== BusinessStatus.REQUESTED && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <p className="text-xs text-gray-500">Pending Additional Categories</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {business.pendingCategories.map((catRequest) => (
                      <span
                        key={catRequest.id}
                        className="px-3 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-medium"
                      >
                        {getBusinessCategoryLabel(catRequest.category)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {business.approvedCategories.length === 0 && business.pendingCategories.length === 0 && (
                <p className="text-sm text-gray-400 italic">No categories</p>
              )}
            </div>
          </div>

          {/* Marketplace - order-first for approved, order-last for pending */}
          <div className={`bg-white border border-gray-200 rounded-lg p-5 ${business.status === BusinessStatus.APPROVED ? 'order-first' : 'order-last'}`}>
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Marketplace</h2>
            <div className="space-y-2">
              {business.status === BusinessStatus.APPROVED ? (
                <Link
                  to={`/operations/products?business=${business.id}`}
                  className="group w-full flex items-center justify-between gap-3 px-3.5 py-2.5 bg-blue-50 border border-blue-100 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100 hover:border-blue-200 transition-all"
                >
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    <span>Products</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs bg-blue-200/50 text-blue-800 px-2 py-0.5 rounded-md font-medium">
                      {business.analytics.activeProducts || 0}
                    </span>
                    <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
              ) : (
                <div className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 bg-gray-50 border border-gray-200 text-gray-400 text-sm font-medium rounded-lg cursor-not-allowed opacity-60">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    <span>Products</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs bg-gray-200/50 text-gray-500 px-2 py-0.5 rounded-md font-medium">
                      {business.analytics.activeProducts || 0}
                    </span>
                  </div>
                </div>
              )}
              {business.status === BusinessStatus.APPROVED ? (
                <Link
                  to={`/operations/services?business=${business.id}`}
                  className="group w-full flex items-center justify-between gap-3 px-3.5 py-2.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-sm font-medium rounded-lg hover:bg-indigo-100 hover:border-indigo-200 transition-all"
                >
                  <div className="flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    <span>Services</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs bg-indigo-200/50 text-indigo-800 px-2 py-0.5 rounded-md font-medium">
                      {business.analytics.activeServices || 0}
                    </span>
                    <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
              ) : (
                <div className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 bg-gray-50 border border-gray-200 text-gray-400 text-sm font-medium rounded-lg cursor-not-allowed opacity-60">
                  <div className="flex items-center gap-2">
                    <Wrench className="w-4 h-4" />
                    <span>Services</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs bg-gray-200/50 text-gray-500 px-2 py-0.5 rounded-md font-medium">
                      {business.analytics.activeServices || 0}
                    </span>
                  </div>
                </div>
              )}
            </div>
            {business.status !== BusinessStatus.APPROVED && (
              <p className="mt-3 px-2 py-1.5 text-xs text-gray-500 bg-gray-50 rounded flex items-start gap-1.5">
                <AlertCircle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                <span>Marketplace access available only for approved businesses</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Terminate Business Modal */}
      {business && (
        <TerminateBusinessModal
          isOpen={showTerminateModal}
          onClose={() => setShowTerminateModal(false)}
          onConfirm={handleTerminate}
          businessName={business.businessName}
        />
      )}

      {/* Start Verification Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showStartVerificationDialog}
        onClose={() => setShowStartVerificationDialog(false)}
        onConfirm={confirmStartVerification}
        title="Start Verification Process?"
        message={`Are you sure you want to start the verification process for "${business?.businessName}"? This will move the business to "Under Verification" status.`}
        confirmText="Start Verification"
        cancelText="Cancel"
        variant={ConfirmDialogVariant.INFO}
        isLoading={actionLoading}
      />
    </div>
  );
};

export default BusinessDetails;
