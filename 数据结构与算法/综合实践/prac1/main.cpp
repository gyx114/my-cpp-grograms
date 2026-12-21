#include "binomial_heap.hpp"
#include <iostream>

using namespace gyx;

int main()
{
    binomial_heap<int> hp;
    int arr[] = {1, 5, 5, 3, 7, 5, 9};
    for (auto i : arr)
    {
        hp.push(i);
    }
    while (!hp.empty())
    {
        std::cout << hp.pop() << " ";
    }
}
