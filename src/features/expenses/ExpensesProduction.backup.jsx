import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { toast, Toaster } from "react-hot-toast";
import Sidebar from '../Sidebar/Sidebar';
import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import styled, { ThemeProvider } from 'styled-components';
import { useTheme } from '../../contextAPI/ThemeContext';
import { SidebarContext } from '../../contextAPI/SidebarContext';
import { apiConfig } from '../../config/apiConfig';
import { Container } from "react-bootstrap";

const { imageBaseUrl } = apiConfig;


const ActivityContainer = styled.div`
  padding: 20px;
  background-color: ${({ theme }) => theme.backgroundColor};
  color: ${({ theme }) => theme.textColor};
  border-radius: 12px;
  box-shadow: 0px 5px 15px rgba(0, 0, 0, 0.1);
  min-height: 100vh;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
  background: ${({ theme }) => theme.cardBackground};
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  th, td {
    border: 1px solid #e0e0e0;
    padding: 10px;
    text-align: left;
  }
  th {
    background: ${({ theme }) => theme.headerBgColor};
    color: ${({ theme }) => theme.textColor};
  }
`;

const FilterContainer = styled.div`
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  flex-wrap: wrap;
`;

const TitleContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
  padding: 20px;
  background-color: ${({ theme }) => theme.backgroundColor};
  color: ${({ theme }) => theme.textColor};
  border-radius: 12px;
  box-shadow: 0px 5px 15px rgba(0, 0, 255, 0.1);
`;

const Select = styled.select`
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  background: ${({ theme }) => theme.cardBackground};
  color: ${({ theme }) => theme.textColor};
  font-size: 14px;
  cursor: pointer;
  &:focus {
    outline: none;
    border-color: #4CAF50;
  }
`;

const Button = styled.button`
  padding: 8px 16px;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  &:hover {
    background: #45a049;
  }
  &:disabled {
    background: #cccccc;
    cursor: not-allowed;
  }
`;

const StatusBadge = styled.span`
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  ${({ status }) => {
    switch(status) {
      case 'waiting':
        return 'background: #fff3cd; color: #856404;';
      case 'pending':
        return 'background: #d1ecf1; color: #0c5460;';
      case 'completed':
        return 'background: #d4edda; color: #155724;';
      case 'rejected':
        return 'background: #f8d7da; color: #721c24;';
      default:
        return 'background: #e2e3e5; color: #383d41;';
    }
  }}
`;

const Modal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
`;

const ModalContent = styled.div`
  background: ${({ theme }) => theme.cardBackground};
  color: ${({ theme }) => theme.textColor};
  border-radius: 12px;
  padding: 30px;
  max-width: 900px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 2px solid #e0e0e0;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: ${({ theme }) => theme.textColor};
  &:hover {
    color: #f44336;
  }
`;

const BillInfo = styled.div`
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 20px;
  p {
    margin: 8px 0;
    strong {
      color: #333;
    }
  }
`;

const BillImageContainer = styled.div`
  margin-top: 15px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 15px;
  background: white;
`;

const ExpensesProduction = () => {
  const { theme } = useTheme();
  const { isSidebarOpen } = useContext(SidebarContext);
  const [data, setData] = useState([]);
  const [approvingIds, setApprovingIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
  });
  const [billModal, setBillModal] = useState({
    visible: false,
    files: [],
    currentFileIndex: 0,
    claim: null,
  });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const queryParams = new URLSearchParams();
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.category) queryParams.append('category', filters.category);

      const response = await axios.get(`${apiConfig.baseURL}/tadaProduction?${queryParams}`);
      console.log(response.data);
      if (response.data && response.data.success) {
        setData(response.data.data);
      } else {
        setError('No data found');
        setData([]);
      }
    } catch (err) {
      setError('Failed to fetch data');
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filters]);




const handleApprove = async (record) => {
  console.log("Approving record:", record);
  
};

  const handleViewBill = async (record) => {
    try {
      const response = await axios.get(`${apiConfig.baseURL}/tadaProduction/${record.id}`);
      
      if (response.data.success) {
        const data = response.data.data;
        
        // Build file objects array
        const fileObjects = [];

        // Add main bill image
        if (data.bill_image_path && data.bill_image_path !== 'null') {
          const fileUrl = `${imageBaseUrl}${encodeURI(data.bill_image_path)}`;

          fileObjects.push({
            url: fileUrl,
            type: data.bill_image_path.toLowerCase().includes('.pdf')
              ? 'application/pdf'
              : 'image/jpeg',
            name: data.bill_image_path,
          });
        }

        // Add additional bills
        if (data.bills && Array.isArray(data.bills)) {
          data.bills.forEach(bill => {
            if (bill.bill_image_path && bill.bill_image_path !== 'null') {
              const fileUrl = `${imageBaseUrl}${encodeURI(bill.bill_image_path)}`;

              fileObjects.push({
                url: fileUrl,
                type: bill.bill_image_path.toLowerCase().includes('.pdf')
                  ? 'application/pdf'
                  : 'image/jpeg',
                name: bill.bill_image_path,
              });
            }
          });
        }

        if (fileObjects.length === 0) {
          toast.warning('No bills attached to this record');
          return;
        }

        // Open bill modal
        setBillModal({
          visible: true,
          files: fileObjects,
          currentFileIndex: 0,
          claim: {
            id: data.id,
            category: data.category,
            vendor: data.vendor,
            amount: data.amount,
            bill_date: data.bill_date,
            bill_description: data.bill_description,
            status: data.status,
            remarks: data.remarks,
          },
        });
      } else {
        toast.error('Failed to load bill details');
      }
    } catch (error) {
      console.error('Error fetching bill details:', error);
      toast.error('Failed to load bill details');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  return (
    <ThemeProvider theme={theme}>
            <Toaster 
              position="top-right"
              toastOptions={{
                success: {
                  style: {
                    background: '#10b981',
                    color: '#fff',
                  },
                  duration: 3000,
                },
                error: {
                  style: {
                    background: '#ef4444',
                    color: '#fff',
                  },
                  duration: 4000,
                },
              }}
            />
            <Header />
            <Container
              fluid
              style={{
                backgroundColor: theme.backgroundColor,
                color: theme.textColor,
                minHeight: "100vh",
                overflowX: "hidden",
                paddingLeft: isSidebarOpen ? "20px" : "0",
                marginLeft: isSidebarOpen ? "225px" : "0",
                transition: "margin-left 0.3s ease",
              }}
            >
      <Sidebar />
     
        <ActivityContainer theme={theme}>
          <h2>Expenses Production</h2>
          
          {/* Filters */}
          <FilterContainer>
            <Select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              theme={theme}
            >
              <option value="">All Status</option>
              <option value="waiting">Waiting</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </Select>

            <Select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              theme={theme}
            >
              <option value="">All Categories</option>
              <option value="Water Tanker">Water Tanker</option>
              <option value="Canteen">Canteen</option>
              <option value="Drinking Water Can">Drinking Water Can</option>
              <option value="Electricity Bill">Electricity Bill</option>
              <option value="Room Rent">Room Rent</option>
              <option value="Staff Room">Staff Room</option>
              <option value="Bus Fare">Bus Fare</option>
            </Select>

            <Button onClick={fetchData}>Refresh</Button>
          </FilterContainer>

          {loading && <div>Loading...</div>}
          {error && <div style={{color:'red'}}>{error}</div>}
          {!loading && !error && (
           <Table theme={theme}>
  <thead>
    <tr>
      <th>ID</th>
      <th>Category</th>
      <th>Description</th>
      <th>Amount</th>
      <th>Vendor</th>
      <th>Bill Date</th>
      <th>Status</th>
      <th>SAP Doc</th>
      <th>Receipt</th>
      <th>Action</th>
    </tr>
  </thead>
  <tbody>
    {data.length === 0 ? (
      <tr>
        <td colSpan="10" style={{textAlign: 'center', padding: '20px'}}>
          No TADA bills found
        </td>
      </tr>
    ) : (
      data.map(row => (
        <tr key={row.id}>
          <td>{row.id}</td>
          <td>{row.category}</td>
          <td>{row.bill_description || '-'}</td>
          <td>{formatCurrency(row.amount)}</td>
          <td>{row.vendor || '-'}</td>
          <td>{formatDate(row.bill_date)}</td>
          <td>
            <StatusBadge status={row.status}>
              {row.status}
            </StatusBadge>
          </td>
          <td>
            {row.sap_doc_number ? (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
                fontSize: '0.85em'
              }}>
                <span style={{fontWeight: '600', color: '#059669'}}>
                  Doc: {row.sap_doc_number}
                </span>
                {row.journal_number && (
                  <span style={{color: '#6b7280', fontSize: '0.9em'}}>
                    J#{row.journal_number}
                  </span>
                )}
              </div>
            ) : (
              <span style={{color: '#9ca3af', fontSize: '0.85em'}}>
                Not Posted
              </span>
            )}
          </td>
          <td>
            <Button onClick={() => handleViewBill(row)}>
              View Bills
            </Button>
          </td>
          <td>
            {row.status === "accounts_approved" || row.status === "paid" || row.sap_doc_number ? (
              <Button disabled style={{ background: '#468d22', color: 'white', cursor: 'default' }}>
                Approved
              </Button>
            ) : (
              <Button 
                onClick={() => handleApprove(row)}
                disabled={approvingIds.has(row.id)}
              >
                {approvingIds.has(row.id) ? 'Processing...' : 'Approve'}
              </Button>
            )}
          </td>
        </tr>
      ))
    )}
  </tbody>
</Table>
          )}
        </ActivityContainer>
        </Container>
        <Footer theme={theme} isSidebarOpen={isSidebarOpen} />
      {/* Bill Modal */}
      {billModal.visible && (
        <Modal>
          <ModalContent theme={theme}>
            <ModalHeader>
              <h2>View Bills</h2>
              <CloseButton
                onClick={() => setBillModal({ ...billModal, visible: false })}
                theme={theme}
              >
                ×
              </CloseButton>
            </ModalHeader>
            
            {billModal.claim && (
              <BillInfo>
                <p><strong>ID:</strong> {billModal.claim.id}</p>
                <p><strong>Category:</strong> {billModal.claim.category}</p>
                <p><strong>Amount:</strong> {formatCurrency(billModal.claim.amount)}</p>
                <p><strong>Vendor:</strong> {billModal.claim.vendor || '-'}</p>
                <p><strong>Date:</strong> {formatDate(billModal.claim.bill_date)}</p>
                {billModal.claim.bill_description && (
                  <p><strong>Description:</strong> {billModal.claim.bill_description}</p>
                )}
                {billModal.claim.remarks && (
                  <p><strong>Remarks:</strong> {billModal.claim.remarks}</p>
                )}
              </BillInfo>
            )}

            <div>
              <h3>Attached Bills ({billModal.files.length})</h3>
              {billModal.files.map((file, index) => (
                <BillImageContainer key={index}>
                  <p style={{marginBottom: '10px', fontWeight: 'bold'}}>
                    Bill {index + 1}: {file.name}
                  </p>
                  {file.type === 'application/pdf' ? (
                    <iframe
                      src={file.url}
                      width="100%"
                      height="600px"
                      title={`Bill ${index + 1}`}
                      style={{border: 'none', borderRadius: '4px'}}
                    />
                  ) : (
                    <img
                      src={file.url}
                      alt={`Bill ${index + 1}`}
                      style={{maxWidth: '100%', height: 'auto', borderRadius: '4px'}}
                      onError={(e) => {
                        console.error('Image failed to load:', file.url);
                        toast.error(`Failed to load image: ${file.name}`);
                      }}
                    />
                  )}
                </BillImageContainer>
              ))}
            </div>
          </ModalContent>
        </Modal>
      )}
    </ThemeProvider>
  );
}

export default ExpensesProduction;