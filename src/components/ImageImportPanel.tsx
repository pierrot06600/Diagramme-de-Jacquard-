import { ImagePlus, Trash2, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { SAMPLE_MOTIFS, SampleMotif } from '../data/sampleMotifs';

interface ImageImportPanelProps {
  imageSrc: string | null;
  imageName: string;
  naturalSize: { width: number; height: number } | null;
  errorMessage: string | null;
  onSelectFile: (file: File) => void;
  onSelectSample: (sample: SampleMotif) => void;
  onStartBlankGrid: () => void;
  onClearImage: () => void;
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function ImageImportPanel({
  imageSrc,
  imageName,
  naturalSize,
  errorMessage,
  onSelectFile,
  onSelectSample,
  onStartBlankGrid,
  onClearImage,
}: ImageImportPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (!ACCEPTED_TYPES.includes(file.type) && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
        return;
      }
      onSelectFile(file);
    }
  };

  return (
    <section id="import" aria-labelledby="import-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="import-heading" className="text-sm font-semibold text-zinc-900">
          1. Image source
        </h2>
        <button
          type="button"
          onClick={onClearImage}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 transition-colors hover:text-red-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{imageSrc ? 'Effacer' : 'Vider la grille'}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        id="image-upload-input"
        aria-label="Importer une image PNG, JPG ou WEBP"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-lg border border-dashed transition-colors ${
          isDragging
            ? 'border-[#23466E] bg-[#23466E]/5'
            : 'border-zinc-300 bg-zinc-50/70'
        }`}
      >
        {imageSrc ? (
          <div className="flex items-center gap-3 p-3">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border border-zinc-200 bg-white">
              <img
                src={imageSrc}
                alt={`Aperçu original : ${imageName}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-xs font-medium text-zinc-900" title={imageName}>
                {imageName}
              </p>
              {naturalSize && (
                <p className="font-mono text-[11px] tabular-nums text-zinc-500">
                  {naturalSize.width} × {naturalSize.height} px
                </p>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
              >
                <Upload className="h-3 w-3" aria-hidden="true" />
                <span>Importer une autre image</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-4 text-center">
            <div className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="text-xs font-medium text-zinc-800">
              Mode création libre actif
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Dessinez sur la grille avec « Retoucher » ou importez une image (PNG, JPG, WEBP)
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-[#23466E] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1B3757] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Choisir un fichier</span>
            </button>
          </div>
        )}
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {errorMessage}
        </p>
      )}

      <div id="exemples" className="space-y-1.5">
        <p className="text-[11px] font-medium text-zinc-500">Modèles ou grille libre</p>
        <div className="grid grid-cols-2 gap-1.5">
          {SAMPLE_MOTIFS.map((sample) => {
            const active = imageSrc === sample.src;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample)}
                aria-pressed={active}
                className={`rounded-md border px-2 py-1.5 text-center text-[11px] font-medium transition-colors truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
                  active
                    ? 'border-[#23466E] bg-[#23466E]/8 text-[#23466E]'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                }`}
                title={sample.label}
              >
                {sample.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onStartBlankGrid}
            aria-pressed={!imageSrc}
            className={`rounded-md border px-2 py-1.5 text-center text-[11px] font-medium transition-colors truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23466E] ${
              !imageSrc
                ? 'border-[#23466E] bg-[#23466E]/8 text-[#23466E]'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
            }`}
          >
            Grille vierge
          </button>
        </div>
      </div>
    </section>
  );
}
