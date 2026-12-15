import { useEffect, useState } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import { inputClass, inputClassLarge } from './FormField';
import { validateImageFile } from '../../utils/storage';
import { useI18n } from '../../i18n/LanguageContext';

/**
 * Upload-or-URL image input.
 * value: { mode: 'upload'|'url', file: File|null, url: string }
 */
export default function ImagePicker({ value, onChange, error, large = false }) {
  const { t } = useI18n();
  const [preview, setPreview] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (!value.file) {
      setPreview('');
      return;
    }
    const u = URL.createObjectURL(value.file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [value.file]);

  const pick = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const problem = validateImageFile(f);
    setLocalError(problem || '');
    onChange({ ...value, file: problem ? null : f });
  };

  const tabLabel = large ? 'text-sm' : 'text-xs';
  const tab = (mode, label) => (
    <button
      type="button"
      onClick={() => onChange({ ...value, mode })}
      className={`px-3 ${large ? 'py-2 min-h-11' : 'py-1 min-h-9'} rounded-lg font-semibold ${tabLabel} ${value.mode === mode ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-100'}`}
    >
      {label}
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap gap-1 mb-2">
        {tab('upload', t('form.photoUpload'))}
        {tab('url', t('form.photoLink'))}
      </div>
      {value.mode === 'upload' ? (
        <label
          className={`flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 rounded-xl ${large ? 'p-5' : 'p-4'} text-center cursor-pointer hover:border-blue-300 hover:bg-blue-50/30 transition-colors`}
        >
          {preview ? (
            <img src={preview} alt={t('form.photoSelected')} className="max-h-40 rounded-lg object-cover" />
          ) : (
            <>
              {large ? <ImagePlus className="w-7 h-7 text-slate-400" /> : <Upload className="w-5 h-5 text-slate-400" />}
              <span className={`font-medium text-slate-700 ${large ? 'text-sm' : 'text-xs'}`}>{t('form.photoTake')}</span>
              <span className={`text-slate-500 ${large ? 'text-[13px]' : 'text-xs'}`}>{t('form.photoTap')}</span>
            </>
          )}
          <input type="file" accept="image/*" className="hidden" onChange={pick} />
          {preview && (
            <span className={`font-semibold text-blue-600 ${large ? 'text-sm' : 'text-xs'}`}>
              {large ? t('form.photoChange') : t('form.photoChangeShort')}
            </span>
          )}
        </label>
      ) : (
        <input
          type="url"
          value={value.url}
          onChange={(e) => onChange({ ...value, url: e.target.value })}
          placeholder="https://example.com/photo.jpg"
          className={large ? inputClassLarge : inputClass}
        />
      )}
      {(localError || error) && (
        <p className={`mt-1.5 font-medium text-red-600 ${large ? 'text-[13px]' : 'text-xs'}`}>{localError || error}</p>
      )}
    </div>
  );
}

export const emptyImageValue = { mode: 'upload', file: null, url: '' };
