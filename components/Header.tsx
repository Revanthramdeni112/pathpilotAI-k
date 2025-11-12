
import React from 'react';
import { useAppContext } from '../hooks/useAppContext';
import type { Page as PageType } from '../types';
import { Page } from '../types';

interface HeaderProps {
  currentPage: PageType;
  onLogout: () => void;
}

const NavLink: React.FC<{
  page: PageType;
  currentPage: PageType;
  onClick: (page: PageType) => void;
  children: React.ReactNode;
  icon: React.ReactNode;
}> = ({ page, currentPage, onClick, children, icon }) => {
  const isActive = currentPage === page;
  return (
    <button
      onClick={() => onClick(page)}
      className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
        isActive ? 'text-blue-600 bg-blue-50' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`}
    >
      {icon}
      <span className="ml-2">{children}</span>
    </button>
  );
};

const Header: React.FC<HeaderProps> = ({ currentPage, onLogout }) => {
  const { userProfile, navigateTo } = useAppContext();

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-blue-600">AI Career Mentor</h1>
            <nav className="hidden md:flex items-center ml-10 space-x-2">
              <NavLink page={Page.Dashboard} currentPage={currentPage} onClick={navigateTo} icon={<DashboardIcon />}>Dashboard</NavLink>
              <NavLink page={Page.Profile} currentPage={currentPage} onClick={navigateTo} icon={<ProfileIcon />}>Profile</NavLink>
              <NavLink page={Page.Matching} currentPage={currentPage} onClick={navigateTo} icon={<MatchingIcon />}>Matching</NavLink>
              <NavLink page={Page.Roadmap} currentPage={currentPage} onClick={navigateTo} icon={<RoadmapIcon />}>Roadmap</NavLink>
            </nav>
          </div>
          <div className="flex items-center">
            <div className="relative">
              <button className="flex items-center text-sm font-medium text-gray-600 hover:text-gray-900">
                <UserIcon />
                <span className="ml-2 hidden sm:inline">{userProfile.fullName}</span>
                <ChevronDownIcon />
              </button>
              {/* Dropdown would go here, simplified to a logout button */}
            </div>
             <button onClick={onLogout} className="ml-4 text-sm font-medium text-gray-600 hover:text-gray-900">Logout</button>
          </div>
        </div>
      </div>
    </header>
  );
};

// SVG Icons
const DashboardIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>;
const ProfileIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>;
const MatchingIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.77-.77-.77a5.4 5.4 0 0 0-7.65 0C2.46 6.51 2 8.6 2 10.64c0 4.34 4.58 8.07 10 11.36 5.42-3.29 10-7.02 10-11.36 0-2.04-.46-4.13-2.58-6.06Z"></path><path d="m15 9-3 3-3-3"></path></svg>;
const RoadmapIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6.52a2.46 2.46 0 1 0-2.51 3.86L9.22 15.61a2.48 2.48 0 1 0-1.15 3.32l8.93-5.24a2.46 2.46 0 1 0 1-7.17Z"></path></svg>;
const UserIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>;
const ChevronDownIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500"><polyline points="6 9 12 15 18 9"></polyline></svg>;

export default Header;
