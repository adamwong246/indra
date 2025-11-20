import React from 'react';

interface ApiUrlInputProps {
  apiUrl: string;
  onApiUrlChange: (url: string) => void;
  onTestConnection: () => void;
  testingConnection: boolean;
}

export const ApiUrlInput: React.FC<ApiUrlInputProps> = ({
  apiUrl,
  onApiUrlChange,
  onTestConnection,
  testingConnection
}) => {
  return (
    <div className="form-group">
      <label>API Gateway URL:</label>
      <input 
        type="text" 
        value={apiUrl} 
        onChange={(e) => onApiUrlChange(e.target.value)}
        placeholder="https://{api-id}.execute-api.{region}.amazonaws.com/prod"
        className="api-url-input"
      />
      <small className="api-url-hint">
        Make sure to include /prod at the end of the URL
      </small>
      <button 
        type="button" 
        onClick={onTestConnection}
        disabled={testingConnection || !apiUrl}
        className="test-api-btn"
      >
        {testingConnection ? 'Testing...' : 'Test API Connection'}
      </button>
    </div>
  );
};
