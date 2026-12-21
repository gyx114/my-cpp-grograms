#ifndef GYX_BINOMIAL_TREE_HPP
#define GYX_BINOMIAL_TREE_HPP

#include "D:\my_projects\cpp_program\数据结构与算法\tests\my_stl\list.hpp"
#include "D:\my_projects\cpp_program\数据结构与算法\tests\my_stl\utility.hpp"

namespace gyx
{

    template <typename T, typename Cmp = less<>>
    struct tree_node
    {
    public:
        T val;
        bool is_infinitesimal;  // 是否是无穷小
        list<tree_node *> sons; // 孩子们
        size_t level;           // 以此节点为根的数的层级
        tree_node *father;      // 父节点
        tree_node(const T &v) : val(v), is_infinitesimal(false), sons(), level(0), father(nullptr) {}

        tree_node(tree_node *&pt1, tree_node *&pt2) // 两个树合并，要求必须level相同，合成level+1的树
        {
            Cmp cmp{};
            if (cmp(*pt1, *pt2))
            { // 1为根，2为子树
                pt1->sons.push_back(pt2);
                pt2->father = pt1;

                val = pt1->val;
                is_infinitesimal = pt1->is_infinitesimal;
                sons = move(pt1->sons);
                level = pt1->level + 1;
                father = nullptr;
                // 此时孩子们的父亲还指向pt1，需要更新为this
                for (auto psubtree : sons)
                {
                    psubtree->father = this;
                }
                delete pt1;
                pt1 = nullptr;
                pt2 = nullptr;
            }
            else
            { // 2为根，1为子树
                pt2->sons.push_back(pt1);
                pt1->father = pt2;

                val = pt2->val;
                is_infinitesimal = pt2->is_infinitesimal;
                sons = move(pt2->sons);
                level = pt2->level + 1;
                father = nullptr;
                // 此时孩子们的父亲还指向pt2，需要更新为this
                for (auto psubtree : sons)
                {
                    psubtree->father = this;
                }
                delete pt2;
                pt1 = nullptr;
                pt2 = nullptr;
            }
        }

        bool operator<(const tree_node &other) const noexcept
        {
            if (is_infinitesimal)
                return true;
            else if (other.is_infinitesimal)
                return false;
            else
                return val < other.val;
        }
    };

    template <typename T, typename Cmp = less<>>
    inline void del_tree(tree_node<T, Cmp> *rt) // 析构一个rt为根的树
    {
        if (!rt)
        {
            return;
        }
        for (auto nd : rt->sons)
        {
            del_tree(nd);
        }
        delete rt;
    }

} // namespace gyx

#endif
