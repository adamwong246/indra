import { CognitoUserPoolTriggerEvent } from 'aws-lambda';

export const handler = async (event: CognitoUserPoolTriggerEvent): Promise<CognitoUserPoolTriggerEvent> => {
    console.log('Email trigger event:', JSON.stringify(event, null, 2));
    
    const developerEmail = process.env.DEVELOPER_EMAIL || 'adamwong246@gmail.com';
    const environment = process.env.ENVIRONMENT || 'test';
    
    // For test environment, modify the email to go to developer
    if (environment === 'test') {
        console.log(`Test environment detected - redirecting email to: ${developerEmail}`);
        
        const originalRecipient = event.request.userAttributes?.email;
        if (originalRecipient) {
            console.log(`Original recipient: ${originalRecipient}`);
            console.log(`Trigger source: ${event.triggerSource}`);
            
            // Modify the email parameters to redirect to developer
            // Note: This approach modifies the email content to show it was redirected
            if (event.request.codeParameter) {
                // For confirmation codes, we can modify the message to include both emails
                event.response.emailSubject = `[REDIRECTED from ${originalRecipient}] ${event.response.emailSubject || 'Indra Confirmation'}`;
                event.response.emailMessage = `This email was originally sent to: ${originalRecipient}\n\n${event.response.emailMessage || ''}\n\n---\nDevelopment Note: This email was redirected to ${developerEmail} for testing.`;
            }
            
            // Set the email to the developer's email
            // Note: This is the key change - we're modifying the destination
            event.request.userAttributes.email = developerEmail;
            
            // Log the redirection
            console.log(`Email redirected from ${originalRecipient} to ${developerEmail}`);
        }
    }
    
    return event;
};
