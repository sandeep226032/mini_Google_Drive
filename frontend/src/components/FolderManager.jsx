import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import ImageList from './ImageList';

const FolderManager = () => {
    const [folders, setFolders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentPath, setCurrentPath] = useState([]); // Array of {id, name}
    const [newFolderName, setNewFolderName] = useState('');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    const currentFolderId = currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;
const fetchFolders = async () => {
        setLoading(true);
        try {
            const url = currentFolderId 
                ? `/folders/${currentFolderId}/children` 
                : '/folders/roots';
            const response = await api.get(url);
            setFolders(response.data.data);
        } catch (error) {
            toast.error('Failed to load folders');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFolders();
    }, [currentFolderId]);

    
    const handleCreateFolder = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                name: newFolderName
            };
            if (currentFolderId) {
                payload.parentFolderId = currentFolderId;
            }
            await api.post('/folders', payload);
            toast.success('Folder created!');
            setNewFolderName('');
            setIsCreateModalOpen(false);
            fetchFolders();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to create folder');
        }
    };

    const navigateToFolder = (folder) => {
        setCurrentPath([...currentPath, { id: folder._id, name: folder.name }]);
    };

    const navigateToBreadcrumb = (index) => {
        if (index === -1) {
            setCurrentPath([]);
        } else {
            setCurrentPath(currentPath.slice(0, index + 1));
        }
    };

    const deleteFolder = async (id) => {
        if (!window.confirm('Are you sure? This will delete all subfolders and files!')) return;
        try {
            await api.delete(`/folders/${id}`);
            toast.success('Folder deleted');
            fetchFolders();
        } catch (error) {
            toast.error('Delete failed');
        }
    };

    return (
        <div className="folder-manager">
            <div className="folder-header">
                <div className="breadcrumbs">
                    <span onClick={() => navigateToBreadcrumb(-1)}>Root</span>
                    {currentPath.map((item, index) => (
                        <React.Fragment key={item.id}>
                            <span> / </span>
                            <span onClick={() => navigateToBreadcrumb(index)}>{item.name}</span>
                        </React.Fragment>
                    ))}
                </div>
                <button className="btn-create" onClick={() => setIsCreateModalOpen(true)}>
                    + New Folder
                </button>
            </div>

            {loading ? (
                <div className="loader">Loading...</div>
            ) : (
                <div className="folder-grid">
                    {folders.length === 0 && <p className="empty-msg">No folders found in this directory.</p>}
                    {folders.map(folder => (
                        <div key={folder._id} className="folder-item">
                            <div className="folder-icon" onClick={() => navigateToFolder(folder)}>
                                📁
                            </div>
                            <div className="folder-info">
                                <span className="folder-name">{folder.name}</span>
                                <span className="folder-size">{(folder.size / 1024).toFixed(2)} KB</span>
                            </div>
                            <button className="btn-delete" onClick={() => deleteFolder(folder._id)}>🗑️</button>
                        </div>
                    ))}
                </div>
            )}

            {currentFolderId && (
                <div className="folder-content-divider">
                    <hr />
                    <ImageList folderId={currentFolderId} />
                </div>
            )}

            {isCreateModalOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h3>Create New Folder</h3>
                        <form onSubmit={handleCreateFolder}>
                            <input 
                                autoFocus
                                type="text" 
                                value={newFolderName} 
                                onChange={(e) => setNewFolderName(e.target.value)}
                                placeholder="Folder Name"
                                required
                            />
                            <div className="modal-actions">
                                <button type="button" onClick={() => setIsCreateModalOpen(false)}>Cancel</button>
                                <button type="submit" className="btn-confirm">Create</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FolderManager;
