import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { Folder, Lightbulb, Users, Plus, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export function Dashboard() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/projects?userId=${user.id}`)
      .then((res) => res.json())
      .then((data) => {
        setProjects(data);
        setLoading(false);
      })
      .catch(console.error);
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
            Welcome back, {user?.name.split(' ')[0]}
          </h1>
          <p className="text-zinc-500 mt-1">
            {user?.role === 'PROJECT_MANAGER'
              ? "Here's an overview of your projects and ideas."
              : "Here are the projects you're contributing to."}
          </p>
        </div>
        {user?.role === 'PROJECT_MANAGER' && (
          <Link
            to="/projects/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200"
          >
            <Plus className="w-5 h-5" />
            New Project
          </Link>
        )}
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <Folder className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-500">Total Projects</p>
              <p className="text-2xl font-bold text-zinc-900">{projects.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
              <Lightbulb className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-500">Total Ideas</p>
              <p className="text-2xl font-bold text-zinc-900">
                {projects.reduce((acc, p) => acc + p.ideaCount, 0)}
              </p>
            </div>
          </div>
        </div>
        {user?.role === 'PROJECT_MANAGER' && (
          <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-500">Total Members</p>
                <p className="text-2xl font-bold text-zinc-900">
                  {projects.reduce((acc, p) => acc + p.memberCount, 0)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Projects List */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-zinc-900">Your Projects</h2>
        </div>

        {projects.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
            <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Folder className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-lg font-medium text-zinc-900 mb-2">No projects yet</h3>
            <p className="text-zinc-500 max-w-sm mx-auto">
              {user?.role === 'PROJECT_MANAGER'
                ? "Get started by creating your first project and inviting team members."
                : "You haven't been added to any projects yet. Wait for a Project Manager to invite you."}
            </p>
            {user?.role === 'PROJECT_MANAGER' && (
              <Link
                to="/projects/new"
                className="inline-flex items-center gap-2 mt-6 px-4 py-2 bg-zinc-900 text-white rounded-xl font-medium hover:bg-zinc-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Project
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="group block bg-white border border-zinc-200 rounded-2xl p-6 hover:border-indigo-300 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-zinc-900 group-hover:text-indigo-600 transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-sm text-zinc-500 mt-1 line-clamp-2">
                      {project.description}
                    </p>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-zinc-50 flex items-center justify-center group-hover:bg-indigo-50 transition-colors">
                    <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-indigo-600" />
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-4 border-t border-zinc-100">
                  <div className="flex items-center gap-1.5 text-sm text-zinc-600">
                    <Users className="w-4 h-4 text-zinc-400" />
                    <span>{project.memberCount} members</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-zinc-600">
                    <Lightbulb className="w-4 h-4 text-zinc-400" />
                    <span>{project.ideaCount} ideas</span>
                  </div>
                  <div className="ml-auto text-xs text-zinc-400">
                    {new Date(project.created_at).toLocaleDateString()}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
