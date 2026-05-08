import  { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const ImageList = ({ folderId }) => {
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        if (folderId) {
            fetchImages();
        }
    }, [folderId]);

    const fetchImages = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/images/folder/${folderId}`);
            setImages(response.data.data);
        } catch (error) {
            toast.error('Failed to load images',error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Basic validation
        if (!file.type.startsWith('image/')) {
            toast.error('Please upload an image file');
            return;
        }

        const formData = new FormData();
        formData.append('image', file);
        formData.append('folderId', folderId);

        setUploading(true);
        try {
            await api.post('/images/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            toast.success('Image uploaded successfully');
            fetchImages(); // Refresh list
        } catch (error) {
            toast.error(error.response?.data?.message || 'Upload failed');
        } finally {
            setUploading(false);
            // Reset input
            e.target.value = null;
        }
    };

    return (
        <div className="image-section">
            <div className="section-header">
                <h3>Images</h3>
                <label className={`upload-btn ${uploading ? 'disabled' : ''}`}>
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input 
                        type="file" 
                        onChange={handleFileUpload} 
                        disabled={uploading} 
                        style={{ display: 'none' }}
                        accept="image/*"
                    />
                </label>
            </div>

            {loading ? (
                <div className="loader">Loading images...</div>
            ) : (
                <div className="image-grid">
                    {images.length === 0 && <p className="empty-msg">No images in this folder.</p>}
                    {images.map((img) => (
                        <div key={img._id} className="image-card">
                            <div className="image-preview">
                                <img src={img.imageLink} alt={img.name} />
                                <div className="image-overlay">
                                    <a href={img.imageLink} target="_blank" rel="noopener noreferrer" className="view-btn">👁️</a>
                                </div>
                            </div>
                            <div className="image-footer">
                                <span className="image-name" title={img.name}>{img.name}</span>
                                <span className="image-size">{(img.size / 1024).toFixed(1)} KB</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ImageList;
