'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { updatesService } from '@/lib/supabase-service';
import { UPDATE_CATEGORIES, Update, UpdateCategory } from '@/lib/types';
import { toast } from '@/hooks/use-toast';
import { ArrowLeft, Save } from 'lucide-react';
import Link from 'next/link';
import { uploadFile } from '@/lib/supabase-storage';

interface UpdateFormProps {
  update?: Update;
}

const toImageArray = (image?: string | string[]) => !image ? [] : Array.isArray(image) ? image.filter(Boolean) : [image];

export default function UpdateForm({ update }: UpdateFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const existingImages = toImageArray(update?.image);
  const [imageUrls, setImageUrls] = useState<string[]>(existingImages);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    title: update?.title || '',
    content: update?.content || '',
    category: update?.category || UPDATE_CATEGORIES[0],
    publishedDate: update?.publishedDate ? new Date(update.publishedDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    isPublished: update?.isPublished || false,
    isFeatured: update?.isFeatured || false,
  });

  const setField = (field: string, value: string | boolean) => setFormData(prev => ({ ...prev, [field]: value }));
  const totalImages = imageUrls.length + imageFiles.length;

  const addImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    if (totalImages >= 10) return toast({ title: 'Limit reached', description: 'You can add up to 10 images per update.' });
    setImageUrls(prev => [...prev, url]);
    setImageUrlInput('');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    const remaining = Math.max(0, 10 - totalImages);
    const selected = files.slice(0, remaining);
    if (files.length > remaining) toast({ title: 'Limit reached', description: 'You can add up to 10 images per update.' });
    setImageFiles(prev => [...prev, ...selected]);
    setImagePreviews(prev => [...prev, ...selected.map(f => URL.createObjectURL(f))]);
    e.target.value = '';
  };

  const removeUrl = (index: number) => setImageUrls(prev => prev.filter((_, i) => i !== index));
  const removeFile = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index]);
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!formData.title.trim() || !formData.content.trim() || !formData.category.trim()) {
      toast({ title: 'Error', description: 'Please fill in all required fields', variant: 'destructive' });
      return;
    }

    setLoading(true);
    const uploaded: string[] = [];
    for (const file of imageFiles) {
      try { uploaded.push(await uploadFile(file, 'updates')); }
      catch (error) {
        console.error('Update image upload error:', error);
        toast({ title: 'Image upload failed', description: `Could not upload ${file.name}.`, variant: 'destructive' });
        setLoading(false);
        return;
      }
    }
    const images = [...imageUrls, ...uploaded].filter(Boolean).slice(0, 10);
    const data = {
      title: formData.title.trim(),
      content: formData.content.trim(),
      category: formData.category as UpdateCategory,
      image: images.length === 0 ? undefined : images.length === 1 ? images[0] : images,
      publishedDate: formData.isPublished ? new Date(formData.publishedDate) : undefined,
      isPublished: formData.isPublished,
      isFeatured: formData.isFeatured,
    };

    const success = update ? await updatesService.update(update.id, data) : Boolean(await updatesService.create(data));
    setLoading(false);
    if (!success) {
      toast({ title: 'Error', description: `Failed to ${update ? 'update' : 'create'} update`, variant: 'destructive' });
      return;
    }
    imagePreviews.forEach(url => URL.revokeObjectURL(url));
    toast({ title: 'Success', description: `Update ${update ? 'updated' : 'created'} successfully` });
    router.push('/dashboard/updates');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/updates"><Button variant="outline" size="sm"><ArrowLeft className="mr-2 h-4 w-4" />Back to Updates</Button></Link>
        <h1 className="text-2xl font-bold text-gray-900">{update ? 'Edit Update' : 'Create Update'}</h1>
      </div>
      <Card className="max-w-3xl">
        <CardHeader><CardTitle>Update Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2"><Label htmlFor="title">Title *</Label><Input id="title" value={formData.title} onChange={e => setField('title', e.target.value)} required /></div>
            <div className="space-y-2"><Label htmlFor="content">Full Content *</Label><Textarea id="content" value={formData.content} onChange={e => setField('content', e.target.value)} rows={10} required /></div>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={formData.category} onValueChange={value => setField('category', value)}>
                  <SelectTrigger id="category"><SelectValue /></SelectTrigger>
                  <SelectContent>{UPDATE_CATEGORIES.map(category => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label htmlFor="publishedDate">Publish Date</Label><Input id="publishedDate" type="date" value={formData.publishedDate} onChange={e => setField('publishedDate', e.target.value)} /></div>
            </div>
            <div className="space-y-3">
              <Label>Images (up to 10)</Label>
              <p className="text-sm text-gray-500">First image is the cover shown on cards. Add more to show a gallery on the update page.</p>
              <div className="flex gap-2">
                <Input value={imageUrlInput} onChange={e => setImageUrlInput(e.target.value)} placeholder="https://image-url..." />
                <Button type="button" variant="outline" onClick={addImageUrl}>Add URL</Button>
              </div>
              <Input type="file" accept="image/*" multiple onChange={handleImageUpload} className="file:mr-4 file:rounded-full file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:text-white hover:file:bg-primary/90" />
              {(imageUrls.length > 0 || imagePreviews.length > 0) && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {imageUrls.map((url, index) => (
                    <div key={`url-${index}-${url}`} className="relative">
                      <div className="aspect-video overflow-hidden rounded-lg border"><img src={url} alt={`Image ${index + 1}`} className="h-full w-full object-cover" /></div>
                      <button type="button" onClick={() => removeUrl(index)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 text-xs">Ã—</button>
                      {index === 0 && imagePreviews.length === 0 && <div className="absolute top-2 left-2 bg-primary text-white px-2 py-1 rounded text-xs">Cover</div>}
                    </div>
                  ))}
                  {imagePreviews.map((preview, index) => (
                    <div key={`file-${index}`} className="relative">
                      <div className="aspect-video overflow-hidden rounded-lg border"><img src={preview} alt={`New ${index + 1}`} className="h-full w-full object-cover" /></div>
                      <button type="button" onClick={() => removeFile(index)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 text-xs">Ã—</button>
                      {imageUrls.length === 0 && index === 0 && <div className="absolute top-2 left-2 bg-primary text-white px-2 py-1 rounded text-xs">Cover</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-4">
              <label className="flex items-center gap-3 text-sm font-medium"><Checkbox checked={formData.isPublished} onCheckedChange={value => setField('isPublished', value === true)} />Publish this update</label>
              <label className="flex items-center gap-3 text-sm font-medium"><Checkbox checked={formData.isFeatured} onCheckedChange={value => setField('isFeatured', value === true)} />Feature this update</label>
            </div>
            <Button type="submit" disabled={loading}><Save className="mr-2 h-4 w-4" />{loading ? 'Saving...' : 'Save Update'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}


