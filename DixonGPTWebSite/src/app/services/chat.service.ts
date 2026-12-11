import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http'; // Import HttpClient
import { Message, Response } from '../models/message.model'; 

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = 'https://chathubdixon-api-ueziest2ivag6.azurewebsites.net/api/v1/chat'; // API endpoint

  private messagesSubject = new BehaviorSubject<Message[]>([
    {
      id: '1',
      content: 'Hello! I\'m your AI Portfolio Assistant. How can I help you today?',
      sender: 'ai',
      timestamp: new Date()
    }
  ]);

  public messages$ = this.messagesSubject.asObservable();

  // Inject HttpClient in the constructor
  constructor(private http: HttpClient) {
    this.initializeEmbeddedProjectContext();
  }

  private initializeEmbeddedProjectContext(): void {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;

    if (sessionStorage.getItem('ChatContext') === null) {
      sessionStorage.setItem('ChatContext', 'DixonJafet/ChatHubDixon');
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('embed') !== '1') return;

    const projectName = params.get('project')?.trim();
    sessionStorage.setItem(
      'ChatContext',
      projectName ? `GitHub project: ${projectName}` : 'NONE'
    );
  }

  private generateId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  sendMessage(content: string): void {
    const userMessage: Message = {
      id: this.generateId(),
      content,
      sender: 'user',
      timestamp: new Date()
    };

    const currentMessages = this.messagesSubject.value;
    this.messagesSubject.next([...currentMessages, userMessage]);

    // Show typing indicator
    this.showTypingIndicator();

    // Call the new method to get AI response from the API
    this.getAiResponse(content);
  }

  private showTypingIndicator(): void {
    const typingMessage: Message = {
      id: 'typing',
      content: '',
      sender: 'ai',
      timestamp: new Date(),
      isTyping: true
    };

    const currentMessages = this.messagesSubject.value;
    // Check if a typing indicator is already present to prevent duplicates
    if (!currentMessages.find(msg => msg.id === 'typing')) {
        this.messagesSubject.next([...currentMessages, typingMessage]);
    }
  }

  private getAiResponse(userMessageContent: string): void {
    const storedChatContext = typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('ChatContext')?.trim()
      : null;
    const chatContext = storedChatContext && storedChatContext.toUpperCase() !== 'NONE'
      ? `ChatContext: ${storedChatContext}\n\n`
      : '';

    // The body for the POST request
    const requestBody = {
      question: `Context: ${chatContext}, Question: ${userMessageContent}.`
      //prompt: `${chatContext} Please provide one brief and concise response. Question: ${userMessageContent} .  Answer:`, // Adjust the key if the API expects something other than 'prompt'
      //max_tokens: 128,
      //temperature: 0.3
    };

    // Make the POST request
    this.http.post<Response>(this.apiUrl, requestBody).subscribe({
      next: (apiResponse) => {
        const aiMessage: Message = {
          id: this.generateId(),
          //content: apiResponse.response, // Use the 'response' property from the API payload
          content: apiResponse.answer,
          sender: 'ai',
          timestamp: new Date()
        };
        
        // Remove typing indicator and add the real response
        const currentMessages = this.messagesSubject.value.filter(msg => msg.id !== 'typing');
        this.messagesSubject.next([...currentMessages, aiMessage]);
      },
      error: (error) => {
        console.error('API call failed:', error);

        // Optional: Send an error message to the chat
        const errorMessage: Message = {
            id: this.generateId(),
            content: "Sorry, I couldn't connect to the AI service. Please try again later.",
            sender: 'ai',
            timestamp: new Date()
        };

        // Remove typing indicator and add the error message
        const currentMessages = this.messagesSubject.value.filter(msg => msg.id !== 'typing');
        this.messagesSubject.next([...currentMessages, errorMessage]);
      }
    });
  }

  getMessages(): Observable<Message[]> {
    return this.messages$;
  }
}