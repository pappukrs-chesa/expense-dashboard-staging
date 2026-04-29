import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Checkbox, Divider } from 'antd';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useAuth } from './AuthContext';
import './Login.css';

const Login = () => {
  const { login, loading } = useAuth();
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    const expired = sessionStorage.getItem('sessionExpired');
    if (expired) {
      sessionStorage.removeItem('sessionExpired');
      setSessionExpired(true);
    }
  }, []);

  const savedUsername = localStorage.getItem('savedUsername') || '';
  const wasRemembered = localStorage.getItem('rememberMe') === 'true';

  const onFinish = async (values) => {
    await login(
      { username: values.username, password: values.password },
      values.remember
    );
  };

  return (
    <div className="login-layout">
      <div className="login-container">
        <div className={`login-box${loading ? ' login-box--loading' : ''}`}>
          <img
            src="https://chesadentalcare.com/assets/img/logo.png"
            className="login-logo"
            alt="CHESA Dental Care"
          />

          {sessionExpired && (
            <div className="session-expired-banner">
              Your session has expired. Please log in again.
            </div>
          )}

          <div className="login-header">
            <h2 className="login-title">FINANCE DASHBOARD</h2>
          </div>

          <Divider className="login-divider" />

          <Form
            name="login"
            className="premium-form"
            initialValues={{
              remember: wasRemembered,
              username: savedUsername,
            }}
            onFinish={onFinish}
            disabled={loading}
          >
            <Form.Item
              name="username"
              rules={[{ required: true, message: 'Please input your User ID!' }]}
            >
              <Input
                prefix={<UserOutlined className="site-form-item-icon" />}
                placeholder="User ID / Service"
                autoComplete="off"
                size="large"
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[{ required: true, message: 'Please input your Password!' }]}
            >
              <Input.Password
                prefix={<LockOutlined className="site-form-item-icon" />}
                placeholder="Password"
                autoComplete="off"
                size="large"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: '24px' }}>
              <Form.Item name="remember" valuePropName="checked" noStyle>
                <Checkbox>Remember me</Checkbox>
              </Form.Item>
              <a className="login-form-forgot" href="#forgot">
                Forgot password?
              </a>
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                className={`premium-btn${loading ? ' premium-btn--loading' : ''}`}
                loading={loading}
                block
              >
                {loading ? 'Authenticating...' : 'SECURE LOGIN'}
              </Button>
            </Form.Item>
          </Form>

          {loading && (
            <div className="login-progress">
              <div className="login-progress-bar" />
              <div className="login-progress-text">
                <SafetyCertificateOutlined />
                <span>Establishing secure connection...</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
