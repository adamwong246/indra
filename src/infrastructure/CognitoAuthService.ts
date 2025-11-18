import { CognitoIdentityProviderClient, AdminGetUserCommand, AdminCreateUserCommand, AdminSetUserPasswordCommand, AdminAddUserToGroupCommand, InitiateAuthCommand, SignUpCommand, ConfirmSignUpCommand, AdminInitiateAuthCommand } from '@aws-sdk/client-cognito-identity-provider';
import { LoginRequest, SignupRequest, AuthResponse } from '../types/auth';

export class CognitoAuthService {
    private cognito: CognitoIdentityProviderClient;
    private userPoolId: string;
    private clientId: string;

    constructor() {
        this.cognito = new CognitoIdentityProviderClient({});
        
        // Use direct environment variables (set by CDK)
        this.userPoolId = process.env.USER_POOL_ID!;
        this.clientId = process.env.USER_POOL_CLIENT_ID!;
        
        if (!this.userPoolId) {
            throw new Error('USER_POOL_ID environment variable not set');
        }
        if (!this.clientId) {
            throw new Error('USER_POOL_CLIENT_ID environment variable not set');
        }
        
        console.log(`CognitoAuthService initialized - Environment: ${process.env.STAGE || 'unknown'}`);
        console.log(`User Pool ID: ${this.userPoolId}`);
        console.log(`Client ID: ${this.clientId}`);
    }

    async signup(signupRequest: SignupRequest): Promise<{ userId: string; email: string; name: string; needsConfirmation: boolean }> {
        try {
            // Sign up the user
            const signUpCommand = new SignUpCommand({
                ClientId: this.clientId,
                Username: signupRequest.email,
                Password: signupRequest.password,
                UserAttributes: [
                    {
                        Name: 'email',
                        Value: signupRequest.email,
                    },
                    {
                        Name: 'given_name',
                        Value: signupRequest.name,
                    },
                ],
            });

            const signUpResult = await this.cognito.send(signUpCommand);
            
            return {
                userId: signUpResult.UserSub!,
                email: signupRequest.email,
                name: signupRequest.name,
                needsConfirmation: true, // Always true since Cognito requires email verification
            };
        } catch (error) {
            console.error('Cognito signup error:', error);
            if (error instanceof Error && error.name === 'UsernameExistsException') {
                throw new Error('Email already exists');
            }
            if (error instanceof Error && error.name === 'InvalidPasswordException') {
                throw new Error('Password does not meet requirements');
            }
            throw new Error('Failed to create user account');
        }
    }

    async confirmSignup(email: string, confirmationCode: string): Promise<void> {
        try {
            const confirmCommand = new ConfirmSignUpCommand({
                ClientId: this.clientId,
                Username: email,
                ConfirmationCode: confirmationCode,
            });
            
            await this.cognito.send(confirmCommand);
        } catch (error) {
            console.error('Cognito confirmation error:', error);
            if (error instanceof Error && error.name === 'CodeMismatchException') {
                throw new Error('Invalid confirmation code');
            }
            if (error instanceof Error && error.name === 'ExpiredCodeException') {
                throw new Error('Confirmation code has expired');
            }
            throw new Error('Failed to confirm user account');
        }
    }

    async login(loginRequest: LoginRequest): Promise<AuthResponse> {
        try {
            const authCommand = new AdminInitiateAuthCommand({
                UserPoolId: this.userPoolId,
                ClientId: this.clientId,
                AuthFlow: 'ADMIN_NO_SRP_AUTH',
                AuthParameters: {
                    USERNAME: loginRequest.email,
                    PASSWORD: loginRequest.password,
                },
            });

            const authResult = await this.cognito.send(authCommand);
            
            if (!authResult.AuthenticationResult?.AccessToken) {
                throw new Error('Authentication failed');
            }

            // Get user details
            const userCommand = new AdminGetUserCommand({
                UserPoolId: this.userPoolId,
                Username: loginRequest.email,
            });

            const userResult = await this.cognito.send(userCommand);
            
            const name = userResult.UserAttributes?.find(attr => attr.Name === 'given_name')?.Value || loginRequest.email;

            return {
                userId: userResult.Username!,
                email: loginRequest.email,
                name,
                token: authResult.AuthenticationResult.AccessToken,
                refreshToken: authResult.AuthenticationResult.RefreshToken,
                idToken: authResult.AuthenticationResult.IdToken,
            };
        } catch (error) {
            console.error('Cognito login error:', error);
            throw new Error('Invalid email or password');
        }
    }

    async verifyToken(accessToken: string): Promise<{ userId: string; email: string; groups: string[] } | null> {
        try {
            // In production, you'd use a JWT verifier or call Cognito's GetUser
            // For now, we'll use AdminGetUser with the token as username (simplified)
            const userCommand = new AdminGetUserCommand({
                UserPoolId: this.userPoolId,
                Username: accessToken, // This is simplified - in production use proper token verification
            });

            const userResult = await this.cognito.send(userCommand);
            
            const email = userResult.UserAttributes?.find(attr => attr.Name === 'email')?.Value;
            const name = userResult.UserAttributes?.find(attr => attr.Name === 'given_name')?.Value;

            if (!email) {
                return null;
            }

            // For now, we'll return basic user info
            // In production, you'd want to check group membership
            return {
                userId: userResult.Username!,
                email,
                groups: ['User'], // Default group
            };
        } catch (error) {
            console.error('Token verification error:', error);
            return null;
        }
    }

    async addUserToGroup(username: string, groupName: string): Promise<void> {
        const command = new AdminAddUserToGroupCommand({
            UserPoolId: this.userPoolId,
            Username: username,
            GroupName: groupName,
        });

        await this.cognito.send(command);
    }

    async resendConfirmationCode(email: string): Promise<void> {
        try {
            const ResendConfirmationCodeCommand = (await import('@aws-sdk/client-cognito-identity-provider')).ResendConfirmationCodeCommand;
            const resendCommand = new ResendConfirmationCodeCommand({
                ClientId: this.clientId,
                Username: email,
            });
            
            await this.cognito.send(resendCommand);
        } catch (error) {
            console.error('Cognito resend confirmation error:', error);
            throw new Error('Failed to resend confirmation code');
        }
    }

    async isUserInGroup(username: string, groupName: string): Promise<boolean> {
        try {
            // This would require listing user groups - for now we'll assume all users are in 'User' group
            // and manually check for admin privileges in the API
            return groupName === 'User';
        } catch (error) {
            return false;
        }
    }
}
