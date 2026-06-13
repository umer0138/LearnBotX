import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, File, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface PDFUploadProps {
  onUploadSuccess?: (response: any) => void;
}

const BACKEND_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export const PDFUpload = ({ onUploadSuccess }: PDFUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    
    if (!selectedFile) return;

    // Validate file type
    if (selectedFile.type !== 'application/pdf') {
      setErrorMessage('Please upload a PDF file');
      setUploadStatus('error');
      toast({
        title: 'Invalid File Type',
        description: 'Only PDF files are allowed',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size
    if (selectedFile.size > MAX_FILE_SIZE) {
      setErrorMessage(`File size must be less than 50MB`);
      setUploadStatus('error');
      toast({
        title: 'File Too Large',
        description: `Maximum file size is 50MB. Your file is ${(selectedFile.size / (1024 * 1024)).toFixed(2)}MB`,
        variant: 'destructive',
      });
      return;
    }

    setFile(selectedFile);
    setUploadStatus('idle');
    setErrorMessage('');
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    setUploadStatus('idle');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();

      // Progress event
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = (e.loaded / e.total) * 100;
          setUploadProgress(Math.round(percentComplete));
        }
      });

      // Load event (success)
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            setUploadStatus('success');
            setFile(null);
            setUploadProgress(0);
            
            toast({
              title: 'Upload Successful',
              description: 'PDF has been sent to the AI engine for processing',
            });

            if (onUploadSuccess) {
              onUploadSuccess(response);
            }

            // Reset file input
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
          } catch (error) {
            setUploadStatus('error');
            setErrorMessage('Invalid response from server');
          }
        } else {
          setUploadStatus('error');
          const errorData = JSON.parse(xhr.responseText);
          setErrorMessage(errorData.error || 'Upload failed');
          
          toast({
            title: 'Upload Failed',
            description: errorData.error || 'Failed to upload PDF',
            variant: 'destructive',
          });
        }
        setUploading(false);
      });

      // Error event
      xhr.addEventListener('error', () => {
        setUploadStatus('error');
        setErrorMessage('Network error. Please check backend server connection.');
        
        toast({
          title: 'Connection Error',
          description: 'Could not reach the server. Please ensure backend is running.',
          variant: 'destructive',
        });
        setUploading(false);
      });

      // Abort event
      xhr.addEventListener('abort', () => {
        setUploadStatus('error');
        setErrorMessage('Upload cancelled');
        setUploading(false);
      });

      xhr.open('POST', `${BACKEND_API_URL}/quiz/generate-from-pdf`);
      xhr.send(formData);
    } catch (error: any) {
      setUploadStatus('error');
      setErrorMessage(error.message || 'Upload failed');
      setUploading(false);

      toast({
        title: 'Upload Error',
        description: error.message || 'Failed to upload PDF',
        variant: 'destructive',
      });
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      const theFile = droppedFiles[0];
      if (theFile.type === 'application/pdf') {
        setFile(theFile);
        setUploadStatus('idle');
        setErrorMessage('');
      } else {
        setErrorMessage('Please drop a PDF file');
        setUploadStatus('error');
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      <div className="rounded-lg border border-dashed border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5 p-8 transition-all hover:border-primary/60">
        {/* Header */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary" />
            Upload PDF for AI Processing
          </h3>
          <p className="text-sm text-muted-foreground">
            Upload a PDF to generate quiz questions automatically using our AI engine
          </p>
        </div>

        {/* Upload Area */}
        <motion.div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          whileHover={{ scale: 1.01 }}
          className="mb-4 cursor-pointer rounded-lg border-2 border-dashed border-primary/40 bg-background/50 p-8 text-center transition-all hover:border-primary/60 hover:bg-primary/5"
        >
          {!file ? (
            <div>
              <Upload className="mx-auto mb-3 h-12 w-12 text-primary/60" />
              <p className="font-medium text-foreground">Drag and drop your PDF here</p>
              <p className="mt-1 text-sm text-muted-foreground">or click to browse (MAX: 50MB)</p>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3">
              <File className="h-8 w-8 text-blue-500" />
              <div className="text-left">
                <p className="font-medium text-foreground">{file.name}</p>
                <p className="text-sm text-muted-foreground">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
          )}
        </motion.div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Progress Bar */}
        {uploading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4"
          >
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-muted-foreground">Uploading...</span>
              <span className="font-medium">{uploadProgress}%</span>
            </div>
            <div className="h-2 rounded-full bg-primary/20 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${uploadProgress}%` }}
                className="h-full bg-gradient-to-r from-primary to-accent"
                transition={{ ease: 'easeOut' }}
              />
            </div>
          </motion.div>
        )}

        {/* Status Messages */}
        {uploadStatus === 'success' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex items-center gap-2 rounded-lg bg-green-500/10 p-3 text-green-700 dark:text-green-400"
          >
            <CheckCircle className="h-5 w-5" />
            <span className="text-sm font-medium">PDF uploaded successfully!</span>
          </motion.div>
        )}

        {uploadStatus === 'error' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex items-center gap-2 rounded-lg bg-red-500/10 p-3 text-red-700 dark:text-red-400"
          >
            <AlertCircle className="h-5 w-5" />
            <span className="text-sm">{errorMessage}</span>
          </motion.div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="flex-1 gap-2 bg-gradient-to-r from-primary to-accent hover:shadow-lg"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Upload PDF
              </>
            )}
          </Button>

          {file && (
            <Button
              onClick={() => {
                setFile(null);
                setUploadStatus('idle');
                setErrorMessage('');
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
              variant="outline"
              className="gap-2"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>

        {/* Server Info */}
        <div className="mt-6 rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">
          <p className="mb-1 font-medium">🤖 Connected to Flask AI Engine</p>
          <p>{BACKEND_API_URL}</p>
        </div>
      </div>
    </motion.div>
  );
};
