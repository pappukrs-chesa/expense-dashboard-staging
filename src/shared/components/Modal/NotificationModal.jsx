import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Typography,
  List,
  ListItem,
  ListItemText,
  Box,
  Paper,
  Grid,
  Button,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import EngineeringIcon from "@mui/icons-material/Engineering";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import SentimentDissatisfiedIcon from "@mui/icons-material/SentimentDissatisfied";
import SentimentSatisfiedAltIcon from "@mui/icons-material/SentimentSatisfiedAlt";
import { toast } from "../../utils/toastUtils";
import React, { useState, useEffect } from "react";

const NotificationModal = ({ open, onClose, data }) => {
  console.log("NotificationModal data:", data);
  const [technicianDataList, setTechnicianDataList] = useState([]);
  const [closeCallsDataList, setCloseCallsDataList] = useState([]);

  useEffect(() => {
    if (data) {
      setTechnicianDataList(data.technicianData || []);
      setCloseCallsDataList(data.closeCallsData || []);
    }
  }, [data]);

  // console.log("Technician Data List:", technicianDataList);
  // console.log("Close Calls Data List:", closeCallsDataList);

  const satisfiedCalls = closeCallsDataList.filter(
    (item) => item.status === "Closed"
  );
  const notSatisfiedCalls = closeCallsDataList.filter(
    (item) => item.status === "Not Satisfied"
  );

  // const handleReadClick = (id) => {
  //   fetch(`https://api.chesadentalcare.com/service_call_read?id=${id}`, {
  //     method: "POST",
  //     headers: {
  //       "Content-Type": "application/json",
  //     },
  //   })
  //     .then((response) => response.json())
  //     .then((data) => {
  //       console.log("Success:", data);
  //       toast.success("Marked as read successfully!");
  //       setCloseCallsDataList((prev) => prev.filter((item) => item.id !== id));
  //     })
  //     .catch((error) => {
  //       console.error("Error:", error);
  //       toast.error("Failed to mark as read!");
  //     });
  // };

  // const handleTechnicianReadClick = (id) => {
  //   fetch(`https://api.chesadentalcare.com/service_technician_read?id=${id}`, {
  //     method: "POST",
  //     headers: {
  //       "Content-Type": "application/json",
  //     },
  //   })
  //     .then((response) => response.json())
  //     .then((data) => {
  //       console.log("Success:", data);
  //       toast.success("Marked as read successfully!");
  //       setTechnicianDataList((prev) => prev.filter((item) => item.id !== id));
  //     })
  //     .catch((error) => {
  //       console.error("Error:", error);
  //       toast.error("Failed to mark as read!");
  //     });
  // };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ position: "relative", pr: 5 }}>
        Notifications
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{
            position: "absolute",
            right: 12,
            top: 12,
            color: (theme) => theme.palette.grey[500],
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ backgroundColor: "#f9f9f9" }}>
        {/* Technician Data */}
        <Paper elevation={2} sx={{ mb: 3, p: 2 }}>
          <Box display="flex" alignItems="center" mb={1}>
            <EngineeringIcon color="primary" sx={{ mr: 1 }} />
            <Typography variant="h6">Technician Data</Typography>
          </Box>

          {/* Unread Technician Data */}
          {technicianDataList.filter((item) => item.read === "unread").length >
          0 ? (
            <List>
              {technicianDataList
                .filter((item) => item.read === "unread")
                .map((item) => (
                  <ListItem
                    key={item.id}
                    divider
                    sx={{ opacity: item.read === "read" ? 0.5 : 1 }}
                  >
                    <ListItemText
                      primary={
                        <Typography
                          variant="subtitle1"
                          color={
                            item.read === "read"
                              ? "text.disabled"
                              : "text.primary"
                          }
                        >
                          Service Call ID: {item.serviceCallId}
                        </Typography>
                      }
                      secondary={
                        <Box
                          display="flex"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Box>
                            <Typography variant="body2" component="span">
                              Customer: {item.customer_name}
                            </Typography>
                            <br />
                            <Typography variant="body2" color="text.secondary">
                              Status: {item.status}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Technician Name: {item.technician_name}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Remarks: {item.Remarks}
                            </Typography>
                          </Box>
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={() =>
                              handleTechnicianReadClick(item.serviceCallId)
                            }
                            disabled={item.read === "read"}
                          >
                            Read
                          </Button>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
            </List>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No Unread Technician Data
            </Typography>
          )}

          {/* Read Technician Data */}
          {technicianDataList.filter((item) => item.read === "read").length >
            0 && (
            <Box mt={2}>
              <Typography variant="h6">Read Technician Data</Typography>
              <List>
                {technicianDataList
                  .filter((item) => item.read === "read")
                  .map((item) => (
                    <ListItem
                      key={item.id}
                      divider
                      sx={{ opacity: item.read === "read" ? 0.5 : 1 }}
                    >
                      <ListItemText
                        primary={
                          <Typography variant="subtitle1" color="text.disabled">
                            Service Call ID: {item.serviceCallId}
                          </Typography>
                        }
                        secondary={
                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                          >
                            <Box>
                              <Typography variant="body2" component="span">
                                Customer: {item.customer_name}
                              </Typography>
                              <br />
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                Status: {item.status}
                              </Typography>
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                Technician Name: {item.technician_name}
                              </Typography>
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                Remarks: {item.Remarks}
                              </Typography>
                            </Box>
                          </Box>
                        }
                      />
                    </ListItem>
                  ))}
              </List>
            </Box>
          )}
        </Paper>

        {/* Close Calls Data */}
        <Paper elevation={2} sx={{ mt: 2, p: 2 }}>
          <Box display="flex" alignItems="center" mb={1}>
            <DoneAllIcon color="success" sx={{ mr: 1 }} />
            <Typography variant="h6">Calls Data</Typography>
          </Box>
          <Grid container spacing={2}>
            {/* Satisfied Calls */}
            <Grid item xs={12} sm={6}>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <SentimentSatisfiedAltIcon color="success" />
                <Typography variant="h6" gutterBottom>
                  Satisfied
                </Typography>
              </Box>

              {/* Unread Satisfied Calls */}
              {satisfiedCalls.filter((item) => item.read === "unread").length >
              0 ? (
                <List>
                  {satisfiedCalls
                    .filter((item) => item.read === "unread")
                    .map((item, idx) => (
                      <ListItem
                        key={idx}
                        divider
                        sx={{ opacity: item.read === "read" ? 0.5 : 1 }}
                      >
                        <ListItemText
                          primary={
                            <Typography
                              variant="subtitle1"
                              color={
                                item.read === "read"
                                  ? "text.disabled"
                                  : "text.primary"
                              }
                            >
                              Service Call ID: {item.serviceCallId}
                            </Typography>
                          }
                          secondary={
                            <Box
                              display="flex"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Box>
                                <Typography variant="body2" component="span">
                                  Customer Phone: {item.customerPhone}
                                </Typography>
                                <br />
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  Status: {item.status}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  Item: {item.ItemCode}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  Solution: {item.Solution}
                                </Typography>
                              </Box>

                              {/* Right side: Button */}
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={() =>
                                  handleReadClick(item.serviceCallId)
                                }
                                disabled={item.read === "read"}
                              >
                                Read
                              </Button>
                            </Box>
                          }
                        />
                      </ListItem>
                    ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No Unread Satisfied Calls
                </Typography>
              )}

              {/* Read Satisfied Calls */}
              {satisfiedCalls.filter((item) => item.read === "read").length >
                0 && (
                <Box mt={2}>
                  <Typography variant="h6">Read Satisfied Calls</Typography>
                  <List>
                    {satisfiedCalls
                      .filter((item) => item.read === "read")
                      .map((item, idx) => (
                        <ListItem
                          key={idx}
                          divider
                          sx={{ opacity: item.read === "read" ? 0.5 : 1 }}
                        >
                          <ListItemText
                            primary={
                              <Typography
                                variant="subtitle1"
                                color={
                                  item.read === "read"
                                    ? "text.disabled"
                                    : "text.primary"
                                }
                              >
                                Service Call ID: {item.serviceCallId}
                              </Typography>
                            }
                            secondary={
                              <Box
                                display="flex"
                                justifyContent="space-between"
                                alignItems="center"
                              >
                                <Box>
                                  <Typography variant="body2" component="span">
                                    Customer Phone: {item.customerPhone}
                                  </Typography>
                                  <br />
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Status: {item.status}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Item: {item.ItemCode}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Solution: {item.Solution}
                                  </Typography>
                                </Box>
                              </Box>
                            }
                          />
                        </ListItem>
                      ))}
                  </List>
                </Box>
              )}
            </Grid>

            {/* Not Satisfied Calls */}
            <Grid item xs={12} sm={6}>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <SentimentDissatisfiedIcon color="error" />
                <Typography variant="h6" gutterBottom>
                  Not Satisfied
                </Typography>
              </Box>

              {/* Unread Not Satisfied Calls */}
              {notSatisfiedCalls.filter((item) => item.read === "unread")
                .length > 0 ? (
                <List>
                  {notSatisfiedCalls
                    .filter((item) => item.read === "unread")
                    .map((item, idx) => (
                      <ListItem
                        key={idx}
                        divider
                        sx={{ opacity: item.read === "read" ? 0.5 : 1 }}
                      >
                        <ListItemText
                          primary={
                            <Typography
                              variant="subtitle1"
                              color={
                                item.read === "read"
                                  ? "text.disabled"
                                  : "text.primary"
                              }
                            >
                              Service Call ID: {item.serviceCallId}
                            </Typography>
                          }
                          secondary={
                            <Box
                              display="flex"
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <Box>
                                <Typography variant="body2" component="span">
                                  Customer Phone: {item.customerPhone}
                                </Typography>
                                <br />
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  Status: {item.status}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  Item: {item.ItemCode}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  Solution: {item.Solution}
                                </Typography>
                              </Box>

                              {/* Right side: Button */}
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={() =>
                                  handleReadClick(item.serviceCallId)
                                }
                                disabled={item.read === "read"}
                              >
                                Read
                              </Button>
                            </Box>
                          }
                        />
                      </ListItem>
                    ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No Unread Not Satisfied Calls
                </Typography>
              )}

              {/* Read Not Satisfied Calls */}
              {notSatisfiedCalls.filter((item) => item.read === "read").length >
                0 && (
                <Box mt={2}>
                  <Typography variant="h6">Read Not Satisfied Calls</Typography>
                  <List>
                    {notSatisfiedCalls
                      .filter((item) => item.read === "read")
                      .map((item, idx) => (
                        <ListItem
                          key={idx}
                          divider
                          sx={{ opacity: item.read === "read" ? 0.5 : 1 }}
                        >
                          <ListItemText
                            primary={
                              <Typography
                                variant="subtitle1"
                                color={
                                  item.read === "read"
                                    ? "text.disabled"
                                    : "text.primary"
                                }
                              >
                                Service Call ID: {item.serviceCallId}
                              </Typography>
                            }
                            secondary={
                              <Box
                                display="flex"
                                justifyContent="space-between"
                                alignItems="center"
                              >
                                <Box>
                                  <Typography variant="body2" component="span">
                                    Customer Phone: {item.customerPhone}
                                  </Typography>
                                  <br />
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Status: {item.status}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Item: {item.ItemCode}
                                  </Typography>
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                  >
                                    Solution: {item.Solution}
                                  </Typography>
                                </Box>
                              </Box>
                            }
                          />
                        </ListItem>
                      ))}
                  </List>
                </Box>
              )}
            </Grid>
          </Grid>
        </Paper>
      </DialogContent>
    </Dialog>
  );
};

export default NotificationModal;
