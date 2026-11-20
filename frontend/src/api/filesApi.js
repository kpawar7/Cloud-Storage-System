import api from "./axios";

export const uploadFile = (file, folderId, onProgress) => {
  const form = new FormData();
  form.append("file", file);
  if (folderId) form.append("folder_id", folderId);
  return api.post("/files/upload", form, {
    onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
  });
};

export const listFiles = (params) => api.get("/files", { params });
export const getFileUrl = (id, download = false) => api.get(`/files/${id}/url`, { params: { download } });
export const getFileText = (id) => api.get(`/files/${id}/text`);
export const updateFile = (id, body) => api.patch(`/files/${id}`, body);
export const deleteFile = (id) => api.delete(`/files/${id}`);
