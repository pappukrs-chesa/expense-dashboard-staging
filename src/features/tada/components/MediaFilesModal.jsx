import React from "react";
import styled from "styled-components";
import { getFileList, hasFiles } from "../utils/tadaUtils";

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  backdrop-filter: blur(5px);
  padding: 16px;
`;

const ModalContent = styled.div`
  background: white;
  padding: 20px;
  border-radius: 12px;
  box-shadow: 0px 5px 15px rgba(0, 0, 0, 0.3);
  width: 70%;
  max-width: 600px;
  max-height: 80vh;
  overflow-y: auto;
  text-align: center;

  @media (max-width: 768px) {
    width: 85%;
    padding: 16px;
  }

  @media (max-width: 575.98px) {
    width: 95%;
    padding: 12px;
    border-radius: 10px;
    max-height: 85vh;

    h2 {
      font-size: 18px;
      margin-bottom: 8px;
    }
  }
`;

const FileGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 10px;

  @media (max-width: 575.98px) {
    gap: 8px;
  }
`;

const FileItem = styled.div`
  margin-right: 10px;
  margin-bottom: 10px;

  @media (max-width: 575.98px) {
    margin-right: 0;
    width: 100%;
  }
`;

const FileImage = styled.img`
  width: 100%;
  max-width: 500px;
  height: auto;
  max-height: 50vh;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.3s;
  border: 2px solid #ddd;
  object-fit: contain;

  @media (max-width: 575.98px) {
    max-width: 100%;
    max-height: 40vh;
    border-radius: 8px;
  }
`;

const ActionRow = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 20px;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;

  @media (max-width: 575.98px) {
    gap: 8px;
    margin-top: 14px;
  }
`;

const actionBtnBase = {
  width: "110px",
  height: "40px",
  padding: "0",
  fontSize: "13px",
  fontWeight: "700",
  borderRadius: "6px",
  border: "none",
  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const MediaFilesModal = ({
  isModalOpen,
  selectedCall,
  setIsModalOpen,
}) => {
  if (!isModalOpen) return null;

  return (
    <Overlay>
      <ModalContent>
        <h2>Media Files</h2>
        {selectedCall && hasFiles(selectedCall) && (
          <FileGrid>
            {getFileList(selectedCall).map((file, index) => {
              const fileUrl = file.url;
              const name = file.name || fileUrl;
              const isImage = /\.(jpe?g|png|gif|bmp|webp)$/i.test(name);
              const isPdf = /\.pdf$/i.test(name);

              return (
                <FileItem key={index}>
                  {isImage ? (
                    <FileImage
                      src={fileUrl}
                      alt={`Photo ${index + 1}`}
                      onClick={() => window.open(fileUrl, "_blank")}
                      onError={(e) => {
                        e.target.style.border = "2px solid red";
                        e.target.alt = `Failed to load: ${name}`;
                      }}
                    />
                  ) : isPdf ? (
                    <button
                      onClick={() => window.open(fileUrl, "_blank")}
                      style={{
                        padding: "10px",
                        border: "1px solid #ccc",
                        borderRadius: "8px",
                        cursor: "pointer",
                        background: "#f0f0f0",
                        width: "100%",
                      }}
                    >
                      View PDF {index + 1}
                    </button>
                  ) : (
                    <span>Unsupported file type</span>
                  )}
                </FileItem>
              );
            })}
          </FileGrid>
        )}
        <ActionRow>
          <button
            style={{
              ...actionBtnBase,
              backgroundColor: "#8c8c8c",
              color: "white",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(140, 140, 140, 0.35)",
            }}
            onClick={() => setIsModalOpen(false)}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = "#595959";
              e.target.style.boxShadow =
                "0 4px 12px rgba(140, 140, 140, 0.5)";
              e.target.style.transform = "translateY(-2px)";
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = "#8c8c8c";
              e.target.style.boxShadow =
                "0 2px 8px rgba(140, 140, 140, 0.35)";
              e.target.style.transform = "translateY(0)";
            }}
          >
            Close
          </button>
        </ActionRow>
      </ModalContent>
    </Overlay>
  );
};

export default MediaFilesModal;
