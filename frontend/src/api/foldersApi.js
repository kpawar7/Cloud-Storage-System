import api from "./axios";

export const listFolders = () => api.get("/folders");
export const createFolder = (name, parent_id) => api.post("/folders", { name, parent_id });
export const updateFolder = (id, body) => api.patch(`/folders/${id}`, body);
export const deleteFolder = (id) => api.delete(`/folders/${id}`);
