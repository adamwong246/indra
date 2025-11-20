import { CognitoIdentityProviderClient, AdminGetUserCommand, AdminCreateUserCommand, AdminSetUserPasswordCommand, AdminAddUserToGroupCommand, InitiateAuthCommand, SignUpCommand, ConfirmSignUpCommand, AdminInitiateAuthCommand } from '@aws-sdk/client-cognito-identity-provider';
import { LoginRequest, SignupRequest, AuthResponse } from '../types/auth';

export interface CognitoAuthServiceConfig {
    userPoolId: string;
    clientId: string;
    region?: string;
}

export class CognitoAuthService {
    private cognito: CognitoIdentityProviderClient;
    private userPoolId: string;
    private clientId: string;

    constructor(config: CognitoAuthServiceConfig) {
        this.cognito = new CognitoIdentityProviderClient({ 
            region: config.region || 'us-east-1' 
        });
        
        this.userPoolId = config.userPoolId;
        this.clientId = config.clientId;
        
        if (!this.userPoolId) {
            throw new Error('userPoolId is required in CognitoAuthService config');
        }
        if (!this.clientId) {
            throw new Error('clientId is required in CognitoAuthService config');
        }
        
        console.log(`CognitoAuthService initialized`);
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
            // Use InitiateAuthCommand instead of AdminInitiateAuthCommand for regular user authentication
            const InitiateAuthCommand = (await import('@aws-sdk/client-cognito-identity-provider')).InitiateAuthCommand;
            
            const authCommand = new InitiateAuthCommand({
                ClientId: this.clientId,
                AuthFlow: 'USER_PASSWORD_AUTH',
                AuthParameters: {
                    USERNAME: loginRequest.email,
                    PASSWORD: loginRequest.password,
                },
            });

            const authResult = await this.cognito.send(authCommand);
            
            if (!authResult.AuthenticationResult?.AccessToken) {
                throw new Error('Authentication failed');
            }

            // Get user details using the access token
            const GetUserCommand = (await import('@aws-sdk/client-cognito-identity-provider')).GetUserCommand;
            const userCommand = new GetUserCommand({
                AccessToken: authResult.AuthenticationResult.AccessToken,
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
            if (error instanceof Error && error.name === 'NotAuthorizedException') {
                throw new Error('Invalid email or password');
            }
            if (error instanceof Error && error.name === 'UserNotConfirmedException') {
                throw new Error('Please confirm your email address before logging in');
            }
            throw new Error('Invalid email or password');
        }
    }

    async verifyToken(accessToken: string): Promise<{ userId: string; email: string; groups: string[] } | null> {
        try {
            // Use GetUserCommand to verify the access token
            const GetUserCommand = (await import('@aws-sdk/client-cognito-identity-provider')).GetUserCommand;
            const userCommand = new GetUserCommand({
                AccessToken: accessToken,
            });

            const userResult = await this.cognito.send(userCommand);
            
            const email = userResult.UserAttributes?.find(attr => attr.Name === 'email')?.Value;
            const name = userResult.UserAttributes?.find(attr => attr.Name === 'given_name')?.Value;

            if (!email) {
                return null;
            }

            return {
                userId: userResult.Username!,
                email,
                groups: ['User'], // Default group - you might want to implement group checking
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

    async adminConfirmSignUp(email: string): Promise<void> {
        try {
            const { AdminConfirmSignUpCommand } = await import('@aws-sdk/client-cognito-identity-provider');
            const confirmCommand = new AdminConfirmSignUpCommand({
                UserPoolId: this.userPoolId,
                Username: email,
            });
            
            await this.cognito.send(confirmCommand);
        } catch (error) {
            console.error('Error confirming user:', error);
            if (error instanceof Error && error.name === 'UserNotFoundException') {
                throw new Error('User not found');
            }
            if (error instanceof Error && error.name === 'InvalidParameterException') {
                throw new Error('User is already confirmed');
            }
            throw new Error('Failed to confirm user');
        }
    }
}
