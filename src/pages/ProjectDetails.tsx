import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, CheckCircle2, Clock, XCircle, Plus, Send, MessageSquare, Users, FolderOpen, Lightbulb } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatDistanceToNow } from 'date-fns';

export function ProjectDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState<any>(null);
  const [ideas, setIdeas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showIdeaForm, setShowIdeaForm] = useState(false);
  const [newIdeaTitle, setNewIdeaTitle] = useState('');
  const [newIdeaDescription, setNewIdeaDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectingIdeaId, setRejectingIdeaId] = useState<number | null>(null);

  const fetchProjectData = async () => {
    try {
      const [projectRes, ideasRes] = await Promise.all([
        fetch(`/api/projects/${id}`),
        fetch(`/api/projects/${id}/ideas`),
      ]);

      if (projectRes.ok && ideasRes.ok) {
        const projectData = await projectRes.json();
        const ideasData = await ideasRes.json();
        setProject(projectData);
        setIdeas(ideasData);
      } else {
        navigate('/');
      }
    } catch (error) {
      console.error('Failed to fetch project details', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [id]);

  const handleSubmitIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIdeaTitle.trim() || !user) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/projects/${id}/ideas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_id: user.id,
          title: newIdeaTitle,
          description: newIdeaDescription,
        }),
      });

      if (res.ok) {
        setNewIdeaTitle('');
        setNewIdeaDescription('');
        setShowIdeaForm(false);
        fetchProjectData();
      }
    } catch (error) {
      console.error('Failed to submit idea', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateIdeaStatus = async (ideaId: number, status: 'APPROVED' | 'REJECTED', reason?: string) => {
    setActionLoading(ideaId);
    try {
      const res = await fetch(`/api/ideas/${ideaId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          rejection_reason: reason,
        }),
      });

      if (res.ok) {
        setIdeas((prev) =>
          prev.map((idea) =>
            idea.id === ideaId ? { ...idea, status, rejection_reason: reason } : idea
          )
        );
        if (status === 'REJECTED') {
          setRejectingIdeaId(null);
          setRejectionReason('');
        }
      }
    } catch (error) {
      console.error('Failed to update idea status', error);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) return null;

  const isManager = user?.role === 'PROJECT_MANAGER';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8 pb-12"
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-xs font-semibold tracking-wide uppercase">
                Project
              </span>
              <span className="text-sm text-zinc-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Created {formatDistanceToNow(new Date(project.created_at))} ago
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
              {project.title}
            </h1>
          </div>
        </div>
        {!isManager && !showIdeaForm && (
          <button
            onClick={() => setShowIdeaForm(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200"
          >
            <Plus className="w-5 h-5" />
            Submit Idea
          </button>
        )}
      </div>

      {/* Project Details Card */}
      <div className="bg-white p-8 rounded-2xl border border-zinc-200 shadow-sm">
        <p className="text-zinc-600 text-lg leading-relaxed mb-8">
          {project.description || 'No description provided.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-zinc-100">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              Project Manager
            </h3>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                {project.manager.name.charAt(0)}
              </div>
              <div>
                <p className="font-medium text-zinc-900">{project.manager.name}</p>
                <p className="text-sm text-zinc-500">{project.manager.email}</p>
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              Members ({project.members.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {project.members.map((member: any) => (
                <div
                  key={member.id}
                  className="px-3 py-1.5 rounded-lg bg-zinc-50 border border-zinc-200 text-sm text-zinc-700 flex items-center gap-2"
                >
                  <div className="w-5 h-5 rounded-full bg-zinc-200 flex items-center justify-center text-xs font-medium">
                    {member.name.charAt(0)}
                  </div>
                  {member.name.split(' ')[0]}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Idea Submission Form */}
      <AnimatePresence>
        {showIdeaForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form
              onSubmit={handleSubmitIdea}
              className="bg-indigo-50/50 p-8 rounded-2xl border border-indigo-100 space-y-6"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-semibold text-indigo-900 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-indigo-600" />
                  New Idea
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIdeaForm(false)}
                  className="text-indigo-400 hover:text-indigo-600 transition-colors"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="ideaTitle" className="block text-sm font-medium text-indigo-900 mb-1.5">
                    Idea Title
                  </label>
                  <input
                    id="ideaTitle"
                    type="text"
                    required
                    value={newIdeaTitle}
                    onChange={(e) => setNewIdeaTitle(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-indigo-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-white"
                    placeholder="What's your brilliant idea?"
                  />
                </div>
                <div>
                  <label htmlFor="ideaDesc" className="block text-sm font-medium text-indigo-900 mb-1.5">
                    Description
                  </label>
                  <textarea
                    id="ideaDesc"
                    rows={4}
                    value={newIdeaDescription}
                    onChange={(e) => setNewIdeaDescription(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-indigo-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-white resize-none"
                    placeholder="Explain how it works, the benefits, and what's needed..."
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting || !newIdeaTitle.trim()}
                  className="px-6 py-2.5 rounded-xl font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
                >
                  {submitting ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit Idea
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ideas List */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
            <FolderOpen className="w-6 h-6 text-zinc-400" />
            Submitted Ideas
            <span className="text-sm font-medium text-zinc-500 bg-zinc-100 px-2.5 py-0.5 rounded-full ml-2">
              {ideas.length}
            </span>
          </h2>
        </div>

        {ideas.length === 0 ? (
          <div className="bg-white border border-zinc-200 border-dashed rounded-2xl p-12 text-center">
            <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-lg font-medium text-zinc-900 mb-2">No ideas yet</h3>
            <p className="text-zinc-500 max-w-sm mx-auto">
              Be the first to contribute an idea to this project.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {ideas.map((idea) => (
              <div
                key={idea.id}
                className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-6 transition-all hover:shadow-md"
              >
                <div className="flex-1 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-zinc-900">{idea.title}</h3>
                      <p className="text-sm text-zinc-500 mt-1 flex items-center gap-2">
                        <span className="font-medium text-zinc-700">{idea.author_name}</span>
                        <span>•</span>
                        {formatDistanceToNow(new Date(idea.created_at))} ago
                      </p>
                    </div>
                    <span
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase flex items-center gap-1.5",
                        idea.status === 'APPROVED' && "bg-emerald-100 text-emerald-700",
                        idea.status === 'REJECTED' && "bg-red-100 text-red-700",
                        idea.status === 'PENDING' && "bg-amber-100 text-amber-700"
                      )}
                    >
                      {idea.status === 'APPROVED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {idea.status === 'REJECTED' && <XCircle className="w-3.5 h-3.5" />}
                      {idea.status === 'PENDING' && <Clock className="w-3.5 h-3.5" />}
                      {idea.status}
                    </span>
                  </div>

                  <p className="text-zinc-600 whitespace-pre-wrap">
                    {idea.description || <span className="italic text-zinc-400">No description provided.</span>}
                  </p>

                  {idea.status === 'REJECTED' && idea.rejection_reason && (
                    <div className="bg-red-50 border border-red-100 rounded-xl p-4 mt-4">
                      <p className="text-sm font-semibold text-red-800 mb-1">Reason for rejection:</p>
                      <p className="text-sm text-red-700">{idea.rejection_reason}</p>
                    </div>
                  )}
                </div>

                {/* Manager Actions */}
                {isManager && idea.status === 'PENDING' && (
                  <div className="md:w-64 flex flex-col gap-3 md:border-l md:border-zinc-100 md:pl-6 pt-6 md:pt-0 border-t border-zinc-100">
                    <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                      Manager Actions
                    </p>
                    
                    {rejectingIdeaId === idea.id ? (
                      <div className="space-y-3 animate-in fade-in zoom-in duration-200">
                        <textarea
                          autoFocus
                          placeholder="Reason for rejection..."
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          className="w-full text-sm px-3 py-2 rounded-lg border border-red-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none resize-none"
                          rows={3}
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setRejectingIdeaId(null);
                              setRejectionReason('');
                            }}
                            className="flex-1 px-3 py-1.5 text-xs font-medium text-zinc-600 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleUpdateIdeaStatus(idea.id, 'REJECTED', rejectionReason)}
                            disabled={!rejectionReason.trim() || actionLoading === idea.id}
                            className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 flex justify-center items-center"
                          >
                            {actionLoading === idea.id ? (
                              <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                              'Confirm'
                            )}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => handleUpdateIdeaStatus(idea.id, 'APPROVED')}
                          disabled={actionLoading === idea.id}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 rounded-xl font-medium transition-colors disabled:opacity-50"
                        >
                          {actionLoading === idea.id ? (
                            <div className="w-4 h-4 border-2 border-emerald-700/30 border-t-emerald-700 rounded-full animate-spin" />
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              Approve Idea
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => setRejectingIdeaId(idea.id)}
                          disabled={actionLoading === idea.id}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white border border-zinc-200 text-red-600 hover:bg-red-50 hover:border-red-200 rounded-xl font-medium transition-colors disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject Idea
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
