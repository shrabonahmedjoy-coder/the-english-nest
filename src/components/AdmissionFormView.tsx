import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Fingerprint,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  RotateCcw,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useAppStore } from '../services/store';
import { AdmissionFormSubmission } from '../types';

interface AdmissionFormViewProps {
  preselectedClass?: string;
  initialSubmission?: AdmissionFormSubmission | null;
  onBack: () => void;
}

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function readImageAsCompressedDataUrl(file: File, maxDim = 420): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

export const AdmissionFormView: React.FC<AdmissionFormViewProps> = ({
  preselectedClass = '',
  initialSubmission = null,
  onBack,
}) => {
  const { siteConfig, batches, submitAdmissionForm } = useAppStore();

  const [name, setName] = useState(initialSubmission?.name || '');
  const [fathersName, setFathersName] = useState(initialSubmission?.fathersName || '');
  const [mothersName, setMothersName] = useState(initialSubmission?.mothersName || '');
  const [dateOfBirth, setDateOfBirth] = useState(initialSubmission?.dateOfBirth || '');
  const [bloodGroup, setBloodGroup] = useState(initialSubmission?.bloodGroup || '');
  const [classOrCourse, setClassOrCourse] = useState(
    initialSubmission?.classOrCourse || preselectedClass || '',
  );
  const [group, setGroup] = useState(initialSubmission?.group || '');
  const [schoolOrCollege, setSchoolOrCollege] = useState(
    initialSubmission?.schoolOrCollege || '',
  );
  const [rollNumber, setRollNumber] = useState(initialSubmission?.rollNumber || '');
  const [academicQualification, setAcademicQualification] = useState(
    initialSubmission?.academicQualification || '',
  );
  const [presentAddress, setPresentAddress] = useState(
    initialSubmission?.presentAddress || '',
  );
  const [permanentAddress, setPermanentAddress] = useState(
    initialSubmission?.permanentAddress || '',
  );
  const [guardianProfession, setGuardianProfession] = useState(
    initialSubmission?.guardianProfession || '',
  );
  const [mobileNo, setMobileNo] = useState(initialSubmission?.mobileNo || '');
  const [dateOfAdmission, setDateOfAdmission] = useState(
    initialSubmission?.dateOfAdmission || new Date().toISOString().slice(0, 10),
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string>(
    initialSubmission?.photoDataUrl || '',
  );
  const [fingerprintDataUrl, setFingerprintDataUrl] = useState<string>(
    initialSubmission?.fingerprintDataUrl || '',
  );
  const [fingerprintVerified, setFingerprintVerified] = useState<boolean>(
    initialSubmission?.fingerprintVerified || false,
  );
  const [includeFingerprintInPrint, setIncludeFingerprintInPrint] = useState<boolean>(
    initialSubmission?.includeFingerprintInPrint ?? true,
  );
  const [declarationAccepted, setDeclarationAccepted] = useState<boolean>(
    initialSubmission?.declarationAccepted ?? true,
  );

  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<AdmissionFormSubmission | null>(
    initialSubmission,
  );
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (preselectedClass && !initialSubmission) {
      setClassOrCourse(preselectedClass);
    }
  }, [preselectedClass, initialSubmission]);

  const cleanWaDigits = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('880')) return digits;
    if (digits.startsWith('0')) return `88${digits}`;
    return `880${digits}`;
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readImageAsCompressedDataUrl(file, 360);
    setPhotoDataUrl(dataUrl);
  };

  const handleFingerprintUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readImageAsCompressedDataUrl(file, 260);
    setFingerprintDataUrl(dataUrl);
    setFingerprintVerified(true);
  };

  const handleCaptureDigitalFingerprint = () => {
    setFingerprintVerified(true);
    setFingerprintDataUrl('');
  };

  const handleReset = () => {
    setName('');
    setFathersName('');
    setMothersName('');
    setDateOfBirth('');
    setBloodGroup('');
    setClassOrCourse(preselectedClass || '');
    setGroup('');
    setSchoolOrCollege('');
    setRollNumber('');
    setAcademicQualification('');
    setPresentAddress('');
    setPermanentAddress('');
    setGuardianProfession('');
    setMobileNo('');
    setDateOfAdmission(new Date().toISOString().slice(0, 10));
    setPhotoDataUrl('');
    setFingerprintDataUrl('');
    setFingerprintVerified(false);
    setDeclarationAccepted(true);
    setSubmittedRecord(null);
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!name.trim() || !fathersName.trim() || !mothersName.trim() || !classOrCourse.trim() || !mobileNo.trim()) {
      setErrorMsg('Please fill out Name, Father\'s Name, Mother\'s Name, Class/Course, and Mobile No.');
      return;
    }
    if (!declarationAccepted) {
      setErrorMsg('Please accept the student discipline declaration before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await submitAdmissionForm({
        name: name.trim(),
        fathersName: fathersName.trim(),
        mothersName: mothersName.trim(),
        dateOfBirth: dateOfBirth.trim(),
        bloodGroup: bloodGroup.trim(),
        classOrCourse: classOrCourse.trim(),
        group: group.trim(),
        schoolOrCollege: schoolOrCollege.trim(),
        rollNumber: rollNumber.trim(),
        academicQualification: academicQualification.trim(),
        presentAddress: presentAddress.trim(),
        permanentAddress: permanentAddress.trim(),
        guardianProfession: guardianProfession.trim(),
        mobileNo: mobileNo.trim(),
        dateOfAdmission: dateOfAdmission.trim(),
        photoDataUrl,
        fingerprintDataUrl,
        fingerprintVerified,
        includeFingerprintInPrint,
        declarationAccepted,
      });
      setSubmittedRecord(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save admission form.');
    } finally {
      setSubmitting(false);
    }
  };

  const fullAddress = `${siteConfig.addressArea.split(',')[0]}, ${siteConfig.addressBuilding} (${siteConfig.addressFloor}), ${siteConfig.addressArea}.`;
  const studentWa = cleanWaDigits(mobileNo);
  const officialWa = cleanWaDigits(siteConfig.officialWhatsapp);

  const orderedFields: Array<{
    num: number;
    label: string;
    content: React.ReactNode;
  }> = [
    {
      num: 1,
      label: 'Name',
      content: (
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name of student"
          required
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
        />
      ),
    },
    {
      num: 2,
      label: "Father's Name",
      content: (
        <input
          type="text"
          value={fathersName}
          onChange={(e) => setFathersName(e.target.value)}
          placeholder="Father's full name"
          required
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
        />
      ),
    },
    {
      num: 3,
      label: "Mother's Name",
      content: (
        <input
          type="text"
          value={mothersName}
          onChange={(e) => setMothersName(e.target.value)}
          placeholder="Mother's full name"
          required
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
        />
      ),
    },
    {
      num: 4,
      label: 'Date of Birth',
      content: (
        <input
          type="date"
          value={dateOfBirth}
          onChange={(e) => setDateOfBirth(e.target.value)}
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900 font-mono-tabular"
        />
      ),
    },
    {
      num: 5,
      label: 'Blood Group',
      content: (
        <div className="flex items-center gap-2">
          <select
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
            className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
          >
            <option value="">Select blood group</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>
      ),
    },
    {
      num: 6,
      label: 'Class/Course',
      content: (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-7">
            <input
              type="text"
              list="admission-batch-options"
              value={classOrCourse}
              onChange={(e) => setClassOrCourse(e.target.value)}
              placeholder="e.g. SSC 27 (Class 10), HSC 28, Spoken"
              required
              className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
            />
            <datalist id="admission-batch-options">
              {batches.map((b) => (
                <option key={b.id} value={`${b.name} (${b.classLabel})`} />
              ))}
            </datalist>
          </div>
          <div className="sm:col-span-5 flex items-center gap-2">
            <span className="text-xs font-bold text-blue-950 whitespace-nowrap shrink-0">
              Group :
            </span>
            <input
              type="text"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="Science / Humanities / Business"
              className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
            />
          </div>
        </div>
      ),
    },
    {
      num: 7,
      label: 'School/College',
      content: (
        <input
          type="text"
          value={schoolOrCollege}
          onChange={(e) => setSchoolOrCollege(e.target.value)}
          placeholder="Name of School or College"
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
        />
      ),
    },
    {
      num: 8,
      label: 'Roll of School/College',
      content: (
        <input
          type="text"
          value={rollNumber}
          onChange={(e) => setRollNumber(e.target.value)}
          placeholder="Class roll number"
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900 font-mono-tabular"
        />
      ),
    },
    {
      num: 9,
      label: 'Academic Qualification',
      content: (
        <input
          type="text"
          value={academicQualification}
          onChange={(e) => setAcademicQualification(e.target.value)}
          placeholder="e.g. JSC / SSC GPA or Current Class"
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
        />
      ),
    },
    {
      num: 10,
      label: 'Present Address',
      content: (
        <input
          type="text"
          value={presentAddress}
          onChange={(e) => setPresentAddress(e.target.value)}
          placeholder="Current residential address"
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
        />
      ),
    },
    {
      num: 11,
      label: 'Permanent Address',
      content: (
        <input
          type="text"
          value={permanentAddress}
          onChange={(e) => setPermanentAddress(e.target.value)}
          placeholder="Permanent home address"
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
        />
      ),
    },
    {
      num: 12,
      label: 'Profession of Guardian',
      content: (
        <input
          type="text"
          value={guardianProfession}
          onChange={(e) => setGuardianProfession(e.target.value)}
          placeholder="Guardian's occupation"
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900"
        />
      ),
    },
    {
      num: 13,
      label: 'Mobile No.',
      content: (
        <div className="flex items-center gap-2">
          <input
            type="tel"
            value={mobileNo}
            onChange={(e) => setMobileNo(e.target.value)}
            placeholder="01XXXXXXXXX"
            required
            className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900 font-mono-tabular"
          />
          {studentWa && (
            <a
              href={`https://wa.me/${studentWa}?text=${encodeURIComponent(
                `Hello ${name || 'Student'}, your Admission Form at ${siteConfig.centreName} has been received.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold whitespace-nowrap shrink-0"
              title="Send quick WhatsApp message to this number"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
          )}
        </div>
      ),
    },
    {
      num: 14,
      label: 'Date of Admission',
      content: (
        <input
          type="date"
          value={dateOfAdmission}
          onChange={(e) => setDateOfAdmission(e.target.value)}
          className="w-full bg-transparent border-b border-dotted border-blue-900/50 focus:border-blue-700 focus:outline-none py-1 text-sm font-medium text-slate-900 font-mono-tabular"
        />
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 sm:px-6 print:bg-white print:p-0">
      {/* Control Toolbar (Hidden on Print) */}
      <div className="no-print max-w-4xl mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-xs">
        <button
          type="button"
          onClick={onBack}
          className="btn-press inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Form
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold shadow-xs"
          >
            <Printer className="w-4 h-4" />
            Print / Save A4 PDF
          </button>
        </div>
      </div>

      {submittedRecord && (
        <div className="no-print max-w-4xl mx-auto mb-5 bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-emerald-950">
                Admission Form Saved Successfully ({submittedRecord.name})
              </p>
              <p className="text-xs text-emerald-800 mt-0.5">
                Stored in Owner Dashboard under Student Form Fillup. You can print or save an A4 PDF copy right now.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-press px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Print A4 Copy
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="no-print max-w-4xl mx-auto mb-5 bg-rose-50 border border-rose-200 rounded-2xl px-5 py-3 text-sm font-medium text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* A4 Official Admission Form Sheet */}
      <form
        onSubmit={handleSubmit}
        className="print-only-sheet max-w-[210mm] mx-auto bg-white border border-blue-200 rounded-2xl overflow-hidden shadow-md relative"
      >
        {/* Top Royal Blue & Gold Header matching the official Admission Form */}
        <div className="relative bg-gradient-to-r from-blue-50 via-white to-sky-50 border-b-4 border-amber-400 px-6 sm:px-8 pt-5 pb-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-4">
              <img
                src={siteConfig.logoUrl || '/assets/aistudio/image_695a812f.png'}
                alt="The English Nest Logo"
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-full object-cover border-2 border-slate-900 bg-white shrink-0"
              />
              <div className="border-l-2 border-blue-900/20 pl-4">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-blue-950 uppercase">
                  {siteConfig.centreName}
                </h1>
                <a
                  href={siteConfig.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 flex items-start gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 max-w-md"
                >
                  <MapPin className="w-3.5 h-3.5 text-blue-800 shrink-0 mt-0.5" />
                  <span>{fullAddress}</span>
                </a>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <a
                    href={`https://wa.me/${officialWa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-900 text-white text-xs font-bold font-mono-tabular hover:bg-blue-800"
                  >
                    <Phone className="w-3 h-3" />
                    {siteConfig.officialWhatsappDisplay}
                  </a>
                  <span className="text-[11px] font-medium text-slate-600">
                    Official WhatsApp · {siteConfig.ownerName} ({siteConfig.ownerQualification})
                  </span>
                </div>
              </div>
            </div>

            {/* Decorative Academic Books + Cap SVG Accent */}
            <div className="hidden md:flex items-center justify-center shrink-0" aria-hidden="true">
              <svg width="92" height="76" viewBox="0 0 92 76" fill="none">
                <rect x="12" y="48" width="68" height="12" rx="3" fill="#0B5ED7" />
                <rect x="18" y="51" width="56" height="6" rx="1" fill="#E0F2FE" />
                <rect x="16" y="34" width="62" height="12" rx="3" fill="#DC2626" />
                <rect x="22" y="37" width="50" height="6" rx="1" fill="#FEF2F2" />
                <polygon points="46,8 80,22 46,34 12,22" fill="#0F172A" />
                <path d="M26 27V36C26 36 35 41 46 41C57 41 66 36 66 36V27" fill="#1E293B" />
                <line x1="69" y1="26" x2="69" y2="44" stroke="#F59E0B" strokeWidth="2.5" />
                <circle cx="69" cy="46" r="3" fill="#F59E0B" />
              </svg>
            </div>
          </div>

          {/* ADMISSION FORM Banner */}
          <div className="mt-4 flex items-center justify-center gap-3">
            <div className="h-[2px] flex-1 bg-gradient-to-r from-transparent via-amber-400 to-amber-500" />
            <div className="px-7 py-1.5 rounded-lg bg-blue-950 border-2 border-amber-400 text-white font-display font-bold text-base sm:text-lg tracking-wider uppercase shadow-xs">
              ADMISSION FORM
            </div>
            <div className="h-[2px] flex-1 bg-gradient-to-l from-transparent via-amber-400 to-amber-500" />
          </div>
        </div>

        {/* Main Form Body */}
        <div className="p-6 sm:px-8 sm:py-6">
          {/* Top 5 rows sit beside the Photo box, remaining rows span full width */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-9 space-y-2.5">
              {orderedFields.slice(0, 5).map((f) => (
                <div key={f.num} className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-md bg-blue-900 text-white font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0">
                    {f.num}.
                  </span>
                  <span className="w-36 sm:w-44 bg-sky-100/90 text-blue-950 text-xs font-bold px-3 py-1.5 rounded-r-lg shrink-0">
                    {f.label}
                  </span>
                  <span className="font-bold text-blue-950 text-sm">:</span>
                  <div className="flex-1 min-w-0">{f.content}</div>
                </div>
              ))}
            </div>

            {/* Right-aligned Photo Frame */}
            <div className="md:col-span-3 flex flex-col items-center">
              <label className="w-32 h-40 rounded-xl border-2 border-blue-900/70 bg-slate-50 flex flex-col items-center justify-center overflow-hidden cursor-pointer hover:border-blue-600 transition-colors relative group">
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt="Student passport preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-2">
                    <UserCheck className="w-10 h-10 text-sky-600 mx-auto mb-1.5" />
                    <span className="text-[11px] font-semibold text-slate-500 block">
                      Upload Photo
                    </span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden no-print"
                />
                <span className="no-print absolute bottom-0 inset-x-0 bg-blue-900/90 text-white text-[10px] font-bold py-1 text-center">
                  Photo
                </span>
                <span className="hidden print:block absolute bottom-0 inset-x-0 bg-blue-900 text-white text-[10px] font-bold py-0.5 text-center">
                  Photo
                </span>
              </label>
            </div>
          </div>

          {/* Remaining Fields 6 - 14 */}
          <div className="mt-2.5 space-y-2.5">
            {orderedFields.slice(5).map((f) => (
              <div key={f.num} className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5">
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="w-6 h-6 rounded-md bg-blue-900 text-white font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0">
                    {f.num}.
                  </span>
                  <span className="w-40 sm:w-44 bg-sky-100/90 text-blue-950 text-xs font-bold px-3 py-1.5 rounded-r-lg shrink-0">
                    {f.label}
                  </span>
                  <span className="hidden sm:inline font-bold text-blue-950 text-sm">:</span>
                </div>
                <div className="flex-1 min-w-0">{f.content}</div>
              </div>
            ))}
          </div>

          {/* Digital Verification (Fingerprint / Consent) */}
          <div
            className={`mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 ${
              !includeFingerprintInPrint ? 'no-print' : ''
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl border border-blue-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                  {fingerprintDataUrl ? (
                    <img
                      src={fingerprintDataUrl}
                      alt="Fingerprint scan"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Fingerprint
                      className={`w-7 h-7 ${
                        fingerprintVerified ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Digital Identity Verification (Fingerprint / Biometric Consent)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Status:{' '}
                    <span
                      className={`font-semibold ${
                        fingerprintVerified ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {fingerprintVerified
                        ? 'Verified & Consented'
                        : 'Pending Verification (Optional)'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCaptureDigitalFingerprint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 text-xs font-semibold"
                >
                  <Fingerprint className="w-3.5 h-3.5" />
                  {fingerprintVerified ? 'Re-Verify Capture' : 'Capture Scan'}
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Scan
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFingerprintUpload}
                    className="hidden"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 ml-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeFingerprintInPrint}
                    onChange={(e) => setIncludeFingerprintInPrint(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Show in Print
                </label>
              </div>
            </div>
          </div>

          {/* Official Declaration Box */}
          <div className="mt-5 rounded-xl border border-sky-300 bg-sky-50/70 px-4 py-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={declarationAccepted}
                onChange={(e) => setDeclarationAccepted(e.target.checked)}
                className="no-print mt-1 rounded border-blue-400 text-blue-700"
              />
              <p className="text-xs sm:text-sm italic font-medium text-blue-950 leading-relaxed">
                &ldquo;I promise that I will obey all the discipline studying in this institution otherwise I have to be compelled to take any punishment of the authority.&rdquo;
              </p>
            </label>
          </div>

          {/* Signature Row: Director | Guardian | Student */}
          <div className="mt-8 pt-2 grid grid-cols-3 gap-6 text-center items-end">
            <div>
              <div className="h-10 flex items-end justify-center mb-1">
                {siteConfig.founderSignatureDataUrl ? (
                  <img
                    src={siteConfig.founderSignatureDataUrl}
                    alt="Director signature"
                    className="max-h-10 object-contain"
                  />
                ) : (
                  <span className="font-display italic text-sm text-blue-900/70">
                    {siteConfig.ownerName}
                  </span>
                )}
              </div>
              <div className="border-t border-blue-950/60 pt-1.5">
                <span className="inline-block px-5 py-1 rounded-full bg-blue-950 text-white text-xs font-bold">
                  Director
                </span>
              </div>
            </div>

            <div>
              <div className="h-10" />
              <div className="border-t border-blue-950/60 pt-1.5">
                <span className="inline-block px-5 py-1 rounded-full bg-blue-950 text-white text-xs font-bold">
                  Guardian
                </span>
              </div>
            </div>

            <div>
              <div className="h-10" />
              <div className="border-t border-blue-950/60 pt-1.5">
                <span className="inline-block px-5 py-1 rounded-full bg-blue-950 text-white text-xs font-bold">
                  Student
                </span>
              </div>
            </div>
          </div>

          {/* Submit Action Row (Hidden on Print) */}
          <div className="no-print mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Submitting records this 14-field admission form in the Owner Dashboard for final enrollment.
            </p>
            <button
              type="submit"
              disabled={submitting}
              style={{
                background: `linear-gradient(135deg, ${siteConfig.primaryColor}, ${siteConfig.secondaryColor})`,
              }}
              className="btn-press w-full sm:w-auto px-6 py-2.5 rounded-xl text-white text-sm font-bold shadow-sm hover:shadow-md disabled:opacity-60"
            >
              {submitting ? 'Saving Form...' : 'Submit Admission Form'}
            </button>
          </div>
        </div>

        {/* Bottom Wave Accent for A4 Sheet */}
        <div className="h-3 bg-gradient-to-r from-blue-900 via-sky-500 to-amber-400" />
      </form>
    </div>
  );
};
