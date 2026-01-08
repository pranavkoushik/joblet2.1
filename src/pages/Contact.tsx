import React, { useState } from 'react';
import { Send, CheckCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { saveContactToSupabase } from '../lib/supabase';

const contactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

type ContactForm = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (data: ContactForm) => {
    setLoading(true);
    setSuccess(false);
    setError('');
    
    try {
      // Send email notification
      const response = await fetch('https://formsubmit.co/ajax/18a3149d55376047021da74162be6ea5', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', 
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          message: data.message,
          _subject: 'New Contact Form Submission',
        })
      });

      if (!response.ok) {
        throw new Error('Failed to send email');
      }

      setSuccess(true);
      reset();
      setTimeout(() => setSuccess(false), 5000);

      // Save to databases (Fire and forget - don't await to prevent blocking UI)
      saveContactToSupabase({
        name: data.name,
        email: data.email,
        subject: 'Contact Form Submission',
        message: data.message,
      }).catch(err => console.warn('Supabase backup failed:', err));

      addDoc(collection(db, 'contacts'), {
        name: data.name,
        email: data.email,
        message: data.message,
        createdAt: serverTimestamp(),
        status: 'new',
      }).catch(err => console.warn('Firebase backup failed:', err));
    } catch (err) {
      console.error('Failed to submit contact form:', err);
      setError('Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-16">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-primary mb-4">Get in Touch</h1>
            <p className="text-xl text-gray-600">
              Have a question or need help? We'd love to hear from you.
            </p>
          </div>

          <div className="card">
            <h2 className="text-2xl font-semibold mb-6">Send us a Message</h2>
            
            {success && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md text-green-700">
                Thank you for your message! We'll get back to you soon.
              </div>
            )}

            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <label className="label">Name</label>
                <input
                  type="text"
                  {...register('name')}
                  className="input"
                  placeholder="Your name"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="label">Email</label>
                <input
                  type="email"
                  {...register('email')}
                  className="input"
                  placeholder="your.email@example.com"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="label">Message</label>
                <textarea
                  {...register('message')}
                  rows={6}
                  className="input"
                  placeholder="Tell us how we can help..."
                />
                {errors.message && (
                  <p className="mt-1 text-sm text-red-600">{errors.message.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full"
              >
                {loading ? (
                  'Sending...'
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2 inline" />
                    Send Message
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {success && (
        <div className="fixed bottom-6 right-6 bg-green-600 text-white px-6 py-4 rounded-lg shadow-xl z-50 flex items-center gap-3 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <CheckCircle className="h-8 w-8" />
          <p className="font-medium text-lg">Message sent! We will contact you back in 24 hours</p>
        </div>
      )}
    </div>
  );
}
